import { useState, useEffect, useMemo } from 'react';
import { fetchAllProducts } from '../api/product.js';
import { fuzzySearchProducts } from '../utils/fuzzySearch.js';

const getProductCategory = (title) => {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('led') || titleLower.includes('bulb') || titleLower.includes('light')) {
    return 'LED Lighting';
  }
  if (titleLower.includes('wire') || titleLower.includes('cable')) {
    return 'Wires & Cables';
  }
  if (titleLower.includes('switch') || titleLower.includes('regulator')) {
    return 'Switches & Sockets';
  }
  if (titleLower.includes('drill') || titleLower.includes('kettle') || titleLower.includes('heater')) {
    return 'Home Appliances';
  }
  if (titleLower.includes('extension') || titleLower.includes('board')) {
    return 'Circuit Protection';
  }
  return 'General';
};

const mapRawToDisplayProduct = (p) => {
  const title = p?.characteristics?.title || 'Untitled Product';
  const imageUrl = p?.characteristics?.images?.primary?.[0]
    || 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=400';

  // Pricing Logic
  const originalPrice = p?.pricing?.basePrice ?? 0;
  // Check for active base discount (set by AdminDiscount)
  const activeDiscountPercent = p?.pricing?.discounts?.find(d => d.type === 'percentage' && d.isActive)?.value || 0;

  let finalPrice = originalPrice;
  let oldPrice = 0;

  if (activeDiscountPercent > 0) {
    // Active Discount: new price is discounted base, old price is base (displayed as strikethrough)
    finalPrice = originalPrice * (1 - activeDiscountPercent / 100);
    oldPrice = originalPrice;
  } else {
    // No Active Discount: old price is comparePrice (if higher than base), new price is base
    if (p?.pricing?.comparePrice > originalPrice) {
      oldPrice = p?.pricing?.comparePrice;
    }
  }

  const categoryFromData = p?.anchor?.subcategory || p?.anchor?.category || getProductCategory(title);

  return {
    'product-id': p._id || p.id,
    'product-title': title,
    'image-url': imageUrl,
    'old-price': String(Math.round(oldPrice)),
    'new-price': String(Math.round(finalPrice)),
    'discount-percentage': activeDiscountPercent,
    'promotion-text': p?.marketing?.promotionText,
    category: categoryFromData,
    rating: p?.rating || 0,
    reviews: p?.reviews || 0,
    status: p?.status || 'active',
    raw: p
  };
};

export const useProducts = (currentUser, isAdmin) => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [rawSource, setRawSource] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const reloadProducts = async () => {
    try {
      setIsLoading(true);
      const data = await fetchAllProducts();
      setRawSource(Array.isArray(data) ? data : []);

      const allProducts = (Array.isArray(data) ? data : []).map(mapRawToDisplayProduct);

      const shouldShowAllProducts = isAdmin;
      const filteredProducts = shouldShowAllProducts
        ? allProducts
        : allProducts.filter(p => p.status === 'active');

      setProducts(filteredProducts);
      setFilteredProducts(filteredProducts);
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to reload products:', error);
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setIsLoading(true);
        const data = await fetchAllProducts();
        if (!isMounted) return;
        setRawSource(Array.isArray(data) ? data : []);

        const allProducts = (Array.isArray(data) ? data : []).map(mapRawToDisplayProduct);

        const shouldShowAllProducts = isAdmin;
        const filteredProducts = shouldShowAllProducts
          ? allProducts
          : allProducts.filter(p => p.status === 'active');

        setProducts(filteredProducts);
        setFilteredProducts(filteredProducts);
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to load products:', error);
        if (!isMounted) return;
        setRawSource([]);
        setProducts([]);
        setFilteredProducts([]);
        setIsLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, [currentUser?.role]);

  // Filter products based on search and category
  useEffect(() => {
    let filtered = products;

    if (searchQuery) {
      filtered = fuzzySearchProducts(filtered, searchQuery, 0.6);
    }

    if (selectedCategory) {
      filtered = filtered.filter(product =>
        product.category && product.category.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    setFilteredProducts(filtered);
  }, [products, searchQuery, selectedCategory]);

  // Compute subcategories
  const subcategories = useMemo(() => {
    const shouldShowAllProducts = isAdmin;
    const filteredSource = shouldShowAllProducts
      ? rawSource
      : rawSource.filter(p => p?.status === 'active');

    const summaries = new Map();
    for (const p of filteredSource) {
      const sub = p?.anchor?.subcategory;
      if (!sub || typeof sub !== 'string' || sub.trim() === '') {
        continue;
      }
      const trimmedSub = sub.trim();
      const key = trimmedSub.toLowerCase();

      const firstImage = p?.characteristics?.images?.primary?.[0]
        || 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=300';

      if (!summaries.has(key)) {
        summaries.set(key, {
          id: key.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          name: trimmedSub,
          image: firstImage,
          productCount: 0
        });
      }

      const s = summaries.get(key);

      // If we found a capitalized version and the current stored name is lowercase, upgrade it
      if (trimmedSub[0] !== trimmedSub[0].toLowerCase() && s.name[0] === s.name[0].toLowerCase()) {
        s.name = trimmedSub;
      }

      s.productCount += 1;
    }
    return Array.from(summaries.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [rawSource, currentUser?.role]);

  // Compute menu tree
  const menuTree = useMemo(() => {
    const shouldShowAllProducts = isAdmin;
    const filteredSource = shouldShowAllProducts
      ? rawSource
      : rawSource.filter(p => p?.status === 'active');

    const categoryMap = new Map();
    for (const p of filteredSource) {
      const a = (p && p.anchor) || {};
      const categoryName = a.category;
      const subcategoryName = a.subcategory || null;
      const subSubcategoryName = a.subSubcategory || null;

      if (!categoryName || typeof categoryName !== 'string' || categoryName.trim() === '') {
        continue;
      }

      if (!categoryMap.has(categoryName)) {
        categoryMap.set(categoryName, new Map());
      }
      const subMap = categoryMap.get(categoryName);
      if (subcategoryName) {
        if (!subMap.has(subcategoryName)) {
          subMap.set(subcategoryName, new Set());
        }
        if (subSubcategoryName) {
          subMap.get(subcategoryName).add(subSubcategoryName);
        }
      }
    }

    return Array.from(categoryMap.entries()).map(([category, subMap]) => ({
      name: category,
      children: Array.from(subMap.entries()).map(([subcategory, subSubs]) => ({
        name: subcategory,
        children: Array.from(subSubs.values()).map((n) => ({ name: n }))
      }))
    }));
  }, [rawSource, currentUser?.role]);

  return {
    products,
    filteredProducts,
    rawSource,
    isLoading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    subcategories,
    menuTree,
    reloadProducts
  };
};