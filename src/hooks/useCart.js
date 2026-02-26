import { useState, useEffect, useRef } from 'react';
import {
  addToCart as apiAddToCart,
  updateCartQuantity as apiUpdateCartQuantity,
  removeFromCart as apiRemoveFromCart,
  clearCart as apiClearCart
} from '../api/user.js';

export const useCart = (currentUser, showToast, handleTokenExpired) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const guestCart = localStorage.getItem('guestCart');
      if (guestCart) {
        return JSON.parse(guestCart);
      }
    } catch (error) {
      console.error('Error loading guest cart from localStorage:', error);
    }
    return [];
  });

  // Ref to keep track of concurrent updates for debouncing
  const updateTimeouts = useRef({});
  // Ref to access current cart state inside async callbacks
  const cartRef = useRef(cartItems);

  useEffect(() => {
    cartRef.current = cartItems;
  }, [cartItems]);

  // Save guest cart to localStorage
  useEffect(() => {
    if (!currentUser) {
      try {
        localStorage.setItem('guestCart', JSON.stringify(cartItems));
      } catch (error) {
        console.error('Error saving guest cart to localStorage:', error);
      }
    }
  }, [cartItems, currentUser]);

  // Helper: Apply Bulk Discount
  const applyBulkDiscount = (item, quantity) => {
    const raw = item.raw || {};
    const pricing = raw.pricing || {};
    const inventory = raw.inventory || {};

    // Normalize bulk offers source
    // Prioritize inventory.bulkQuantityTiers (from admin definition)
    let bulkOffers = inventory.bulkQuantityTiers || pricing.bulkOffers || item.bulkOffers || [];

    // Default: use existing price (or standard discounted price)
    const rawBasePrice = Number(pricing.basePrice);
    const activeDiscountPercent = Number(pricing.discounts?.find(d => d.type === 'percentage' && d.isActive)?.value || 0);

    // Determine the "Standard" Unit Price (without bulk)
    let standardUnitPrice;
    if (!isNaN(rawBasePrice) && rawBasePrice > 0) {
      if (activeDiscountPercent > 0) {
        standardUnitPrice = rawBasePrice * (1 - activeDiscountPercent / 100);
      } else {
        standardUnitPrice = rawBasePrice;
      }
    } else {
      // Fallback if raw data missing: trust the item's current info
      const oldPrice = Number(item['old-price']);
      const currentPrice = Number(item['new-price']);
      standardUnitPrice = (oldPrice && oldPrice > currentPrice) ? currentPrice : currentPrice;
    }

    if (!bulkOffers.length) {
      return {
        ...item,
        'new-price': String(standardUnitPrice),
        'bulk-discount-applied': false
      };
    }

    // Find applicable bulk offer with strict range checking
    const applicableOffer = bulkOffers.find(offer => {
      const min = Number(offer.min || offer.minQuantity || 0);
      const max = (offer.max || offer.maxQuantity) ? Number(offer.max || offer.maxQuantity) : Infinity;

      return quantity >= min && quantity <= max;
    });

    if (applicableOffer) {
      const bulkPercent = Number(applicableOffer.percentage || applicableOffer.discountPercentage || 0);

      // Bulk discount is typically on the Base Price (replacing standard discount)
      const baseForBulk = (!isNaN(rawBasePrice) && rawBasePrice > 0) ? rawBasePrice : standardUnitPrice;

      const newPrice = baseForBulk * (1 - bulkPercent / 100);

      const min = applicableOffer.min || applicableOffer.minQuantity;
      const max = applicableOffer.max || applicableOffer.maxQuantity;
      const label = max ? `Buy ${min}-${max}` : `Buy ${min}+`;

      return {
        ...item,
        'new-price': String(newPrice),
        'bulk-discount-applied': true,
        'bulk-offer-label': label,
        'discount-percentage': bulkPercent
      };
    } else {
      // If no bulk tier applies (e.g. qty=1), revert to Standard Price & Discount
      return {
        ...item,
        'new-price': String(standardUnitPrice),
        'bulk-discount-applied': false,
        'discount-percentage': activeDiscountPercent,
        'bulk-offer-label': undefined
      };
    }
  };

  const handleAddToCart = async (product, quantity = 1) => {
    // Guest user cart management
    if (!currentUser) {
      const inventory = product.raw?.inventory;
      if (inventory?.availableQuantity === 0) {
        showToast('Product is out of stock.', 'error');
        return;
      }

      const existingIndex = cartItems.findIndex(
        item => item['product-id'] === product['product-id'] ||
          item['product-title'] === product['product-title']
      );

      let newCartItems;
      if (existingIndex !== -1) {
        const newQuantity = cartItems[existingIndex].quantity + quantity;

        if (inventory && newQuantity > inventory.availableQuantity) {
          showToast(`Only ${inventory.availableQuantity} items available in stock.`, 'warning');
          return;
        }

        newCartItems = [...cartItems];
        // Apply Bulk Discount Logic
        const updatedItem = applyBulkDiscount(newCartItems[existingIndex], newQuantity);

        newCartItems[existingIndex] = {
          ...updatedItem,
          quantity: newQuantity
        };
      } else {
        if (inventory && quantity > inventory.availableQuantity) {
          showToast(`Only ${inventory.availableQuantity} items available in stock.`, 'warning');
          return;
        }

        // Apply Bulk Discount Logic for initial add
        const productWithDiscount = applyBulkDiscount(product, quantity);

        const cartItem = {
          ...productWithDiscount,
          quantity: quantity
        };
        newCartItems = [...cartItems, cartItem];
      }

      setCartItems(newCartItems);
      showToast('Added to cart.', 'success');
      return;
    }

    // Logged-in user cart management
    try {
      // Calculate potential total quantity to apply correct discount
      // Check if item exists in local cart state (which reflects backend)
      const existingItem = cartItems.find(
        item => item['product-id'] === product['product-id'] ||
          item['product-title'] === product['product-title']
      );
      const currentQty = existingItem ? existingItem.quantity : 0;
      const totalQty = currentQty + quantity;

      // Apply discount to the product payload
      // Note: This relies on backend accepting the price from payload OR backend having same logic.
      // We send 'product' which has 'new-price'.
      const productWithDiscount = applyBulkDiscount(product, totalQty);

      const response = await apiAddToCart(productWithDiscount, quantity);

      // Preserve 'raw' data and re-apply bulk discounts (backend might not return raw)
      const processedCart = response.cart.map(newItem => {
        const oldItem = cartItems.find(c =>
          (c['product-id'] === newItem['product-id']) ||
          (c['product-title'] === newItem['product-title'])
        );
        // Fallback to the product being added if not in cart
        const sourceRaw = newItem.raw || oldItem?.raw || (
          (newItem['product-id'] === product['product-id'] || newItem['product-title'] === product['product-title'])
            ? product.raw
            : undefined
        );

        const itemWithRaw = { ...newItem, raw: sourceRaw };
        return applyBulkDiscount(itemWithRaw, itemWithRaw.quantity);
      });

      setCartItems(processedCart);
      showToast('Added to cart.', 'success');
    } catch (error) {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return;
      }

      if (error.message?.includes('Only 0 items available')) {
        showToast('Product is out of stock.', 'error');
      } else if (error.message?.includes('out of stock') || error.message?.includes('Out of stock')) {
        showToast('Product is out of stock.', 'error');
      } else if (error.message?.includes('Only') && error.message?.includes('available in stock')) {
        showToast(error.message, 'warning');
      } else if (error.message?.includes('Cannot add') && error.message?.includes('items available')) {
        showToast(error.message, 'warning');
      } else if (error.message?.includes('Product not found')) {
        showToast('Product is not available.', 'warning');
      } else {
        showToast(error.message || 'Failed to add to cart. Please try again.', 'warning');
      }
    }
  };

  const handleUpdateQuantity = async (index, quantity) => {
    // 1. Optimistic Update (Immediate UI Reflection)
    const newCartItems = [...cartItems];

    if (quantity === '') {
      newCartItems[index] = { ...newCartItems[index], quantity: '' };
      setCartItems(newCartItems);
      return;
    }

    // Safety check for inventory limits (Client-side)
    const product = newCartItems[index];
    const inventory = product.raw?.inventory;

    // Check inventory
    if (inventory && quantity > inventory.availableQuantity) {
      showToast(`Only ${inventory.availableQuantity} items available in stock.`, 'warning');
      // Clamp to max
      quantity = inventory.availableQuantity;
    }

    if (quantity < 1) quantity = 1;

    // Apply Bulk Discount Logic Locally
    const updatedItem = applyBulkDiscount(product, quantity);
    newCartItems[index] = { ...updatedItem, quantity: quantity };
    setCartItems(newCartItems);

    // If guest, we are done
    if (!currentUser) return;

    // 2. Debounced API Call for Logged-in Users
    const productId = product['product-id'] || product['product-title'];

    // Clear any pending timeout for this product
    if (updateTimeouts.current[productId]) {
      clearTimeout(updateTimeouts.current[productId]);
    }

    // Set a new timeout
    updateTimeouts.current[productId] = setTimeout(async () => {
      try {
        const response = await apiUpdateCartQuantity(productId, quantity);

        // Preserve 'raw' data and re-apply bulk discounts
        // IMPORTANT: Use cartRef.current to get the latest cart items
        const currentItems = cartRef.current;

        const processedCart = response.cart.map(newItem => {
          const oldItem = currentItems.find(c =>
            (c['product-id'] === newItem['product-id']) ||
            (c['product-title'] === newItem['product-title'])
          );
          const itemWithRaw = { ...newItem, raw: newItem.raw || oldItem?.raw };
          return applyBulkDiscount(itemWithRaw, itemWithRaw.quantity);
        });

        setCartItems(processedCart);
      } catch (error) {
        if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
          handleTokenExpired();
          return;
        }

        if (error.message?.includes('Only 0 items available')) {
          showToast('Product is out of stock.', 'error');
        } else if (error.message?.includes('out of stock') || error.message?.includes('Out of stock')) {
          showToast('Product is out of stock.', 'error');
        } else if (error.message?.includes('Only') && error.message?.includes('available in stock')) {
          showToast(error.message, 'warning');
        } else if (error.message?.includes('Cannot') && error.message?.includes('items available')) {
          showToast(error.message, 'warning');
        } else if (error.message?.includes('Product not found')) {
          showToast('Product is not available.', 'warning');
        } else {
          showToast(error.message || 'Failed to update quantity.', 'warning');
        }
      } finally {
        delete updateTimeouts.current[productId];
      }
    }, 500); // 500ms debounce
  };

  const handleRemoveItem = async (index) => {
    const removedTitle = cartItems[index]?.['product-title'] || 'Item';

    if (!currentUser) {
      const newCartItems = cartItems.filter((_, i) => i !== index);
      setCartItems(newCartItems);
      showToast(`${removedTitle} removed from cart.`, 'info');
      return;
    }

    try {
      const productId = cartItems[index]['product-id'] || cartItems[index]['product-title'];
      const response = await apiRemoveFromCart(productId);
      setCartItems(response.cart);
      showToast(`${removedTitle} removed from cart.`, 'info');
    } catch (error) {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return;
      }

      showToast('Failed to remove item. Please try again.', 'warning');
    }
  };

  const handleRemoveItems = async (indices) => {
    if (!indices || indices.length === 0) return;

    // Filter out duplicates and sort descending
    const uniqueIndices = [...new Set(indices)].sort((a, b) => b - a);

    if (!currentUser) {
      const newCartItems = cartItems.filter((_, i) => !uniqueIndices.includes(i));
      setCartItems(newCartItems);
      return;
    }

    try {
      // Optimistic update
      const newCartItems = cartItems.filter((_, i) => !uniqueIndices.includes(i));
      setCartItems(newCartItems);

      // Fire API calls
      const itemsToRemove = uniqueIndices.map(i => cartItems[i]).filter(Boolean);
      await Promise.all(itemsToRemove.map(item => {
        const pid = item['product-id'] || item['product-title'];
        return apiRemoveFromCart(pid);
      }));

    } catch (error) {
      console.error("Batch remove error", error);
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return;
      }
    }
  };

  const handleClearCart = async () => {
    if (!currentUser) {
      setCartItems([]);
      showToast('Cart cleared successfully.', 'success');
      return { success: true };
    }

    try {
      await apiClearCart();
      setCartItems([]);
      showToast('Cart cleared successfully.', 'success');
      return { success: true };
    } catch (error) {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return { success: false };
      }

      showToast('Failed to clear cart. Please try again.', 'warning');
      return { success: false };
    }
  };

  const getTotalCartItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  return {
    cartItems,
    setCartItems,
    handleAddToCart,
    handleUpdateQuantity,
    handleRemoveItem,
    handleRemoveItems,
    handleClearCart,
    getTotalCartItems
  };
};