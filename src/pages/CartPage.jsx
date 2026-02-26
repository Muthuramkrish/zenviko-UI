import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Minus, Trash2, ShoppingBag, EyeOff, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { calculateOrderSummary, calculateItemTotal, getProductDisplayData } from '../utils/cartUtils';
import { getHandleCharges } from '../api/product';
const CartPage = ({ items, onBack, onUpdateQuantity, onRemoveItem, onCheckout, clearCart, onOpenDetails, isGuestUser = false, unselectedIds: propUnselectedIds, setUnselectedIds: propSetUnselectedIds }) => {
  const { currentUser } = useAuth();
  const isAdmin = ['staff', 'admin', 'manager', 'superadmin'].includes(currentUser?.role);

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  }, []);

  const getItemId = (item) => item['product-id'] || item['product-title'];

  // Use props if available, else local state (fallback)
  const [localUnselectedIds, setLocalUnselectedIds] = useState(new Set());
  const unselectedIds = propUnselectedIds || localUnselectedIds;
  const setUnselectedIds = propSetUnselectedIds || setLocalUnselectedIds;

  const [handleCharges, setHandleCharges] = useState([]);

  useEffect(() => {
    getHandleCharges().then(data => setHandleCharges(data)).catch(err => console.error("Failed to load handle charges", err));
  }, []);

  const toggleItem = (itemId) => {
    const newUnselected = new Set(unselectedIds);
    if (newUnselected.has(itemId)) {
      newUnselected.delete(itemId);
    } else {
      newUnselected.add(itemId);
    }
    setUnselectedIds(newUnselected);
  };

  const areAllSelected = items.length > 0 && unselectedIds.size === 0;
  const isIndeterminate = unselectedIds.size > 0 && unselectedIds.size < items.length;

  const toggleAll = () => {
    if (unselectedIds.size === 0) {
      // Deselect all
      const allIds = items.map(getItemId);
      setUnselectedIds(new Set(allIds));
    } else {
      // Select all
      setUnselectedIds(new Set());
    }
  };

  // 1. Map items to include original index
  // 2. Sort: Selected items first, Unselected last
  const sortedItemsWithIndex = useMemo(() => {
    return items.map((item, index) => ({ ...item, originalIndex: index }))
      .sort((a, b) => {
        const isSelectedA = !unselectedIds.has(getItemId(a));
        const isSelectedB = !unselectedIds.has(getItemId(b));
        if (isSelectedA === isSelectedB) return 0;
        return isSelectedA ? -1 : 1;
      });
  }, [items, unselectedIds]);

  const selectedItems = useMemo(() => items.filter(item => !unselectedIds.has(getItemId(item))), [items, unselectedIds]);

  const { subtotal, shipping, tax, total: roundedTotal, roundOff } = calculateOrderSummary(selectedItems, undefined, handleCharges);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Enhanced Header */}
      <motion.div
        className="bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-100 sticky top-0 z-40"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center justify-between h-14 sm:h-16 gap-2">
            <button
              onClick={() => window.history.back()}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-all duration-500 text-sm md:text-base hover:scale-110 group bg-white/50 backdrop-blur-sm rounded-xl px-4 py-2 hover:bg-white/80 hover:shadow-lg border border-gray-200/50 hover:border-gray-300"
            >
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 mr-2 group-hover:-translate-x-1 group-hover:scale-110 transition-all duration-300" />
              <span className="hidden sm:inline font-medium">Back</span>
            </button>
            <h1 className="absolute left-1/2 -translate-x-1/2 text-base sm:text-lg font-semibold text-gray-900 text-center truncate px-2 w-auto max-w-[60%]">Shopping Cart</h1>
            {items.length > 1 && (
              <button
                onClick={() => clearCart()}
                className="flex items-center justify-center sm:justify-start text-gray-600 hover:text-red-600 transition-all duration-500 text-sm md:text-base hover:scale-105 group bg-white/50 backdrop-blur-sm rounded-xl px-2 py-2 sm:px-4 hover:bg-red-50/80 hover:shadow-lg border border-gray-200/50 hover:border-red-200 min-w-[40px] sm:min-w-fit"
              >
                <Trash2 className="w-5 h-5 sm:mr-2 group-hover:scale-110 group-hover:animate-bounce transition-all duration-300" />
                <span className="hidden sm:inline font-medium">Clear Cart</span>
              </button>
            )}
          </div>
          {/* Select All Row */}
          {items.length > 0 && (
            <div className="flex items-center gap-3 py-2 px-1 mt-2">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all duration-200 ${areAllSelected ? 'bg-primary-600 border-primary-600' : 'bg-white border-gray-300 group-hover:border-primary-500'
                  }`}>
                  {areAllSelected && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  {isIndeterminate && <div className="w-2.5 h-2.5 bg-primary-600 rounded-sm" />}
                </div>
                <input type="checkbox" className="hidden" checked={areAllSelected} onChange={toggleAll} />
                <span className="text-sm font-medium text-gray-700 group-hover:text-primary-700">Select All ({items.length} items)</span>
              </label>
            </div>
          )}
        </div>
      </motion.div>

      {/* Content */}
      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8">
        {
          items.length === 0 ? (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">Your cart is empty</p>
              <p className="text-gray-400 text-sm">Add some products to get started</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
              {/* Items */}
              <motion.div
                className="lg:col-span-2 space-y-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ staggerChildren: 0.1 }}
              >
                <AnimatePresence>
                  {sortedItemsWithIndex.map((item) => {
                    const index = item.originalIndex; // Original index for callbacks
                    const status = item.raw?.status || item.status || 'active';
                    const isInactive = status !== 'active';
                    const statusConfig = {
                      draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
                      inactive: "bg-orange-100 text-orange-800 border-orange-200",
                      discontinued: "bg-red-100 text-red-800 border-red-200"
                    };
                    const currStatusConfig = statusConfig[status] || statusConfig.inactive;
                    const isSelected = !unselectedIds.has(getItemId(item));

                    return (
                      <motion.div
                        key={`${item['product-id']}-${index}`}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20, scale: 0.95 }}
                        transition={{ duration: 0.4 }}
                        className={`flex flex-col xs:flex-row xs:items-start space-x-0 xs:space-x-4 p-4 sm:p-6 bg-white rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-500 group ${!isSelected ? 'opacity-60 grayscale-[0.5]' : ''}`}
                      >
                        {/* Item Checkbox */}
                        <div className="absolute top-4 left-4 z-10 xs:static xs:mt-1 font-sans">
                          <label onClick={(e) => e.stopPropagation()} className="cursor-pointer">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all duration-200 ${isSelected
                              ? 'bg-primary-600 border-primary-600 shadow-sm scale-110'
                              : 'bg-white border-gray-300 hover:border-primary-500'
                              }`}>
                              {isSelected && (
                                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <input
                              type="checkbox"
                              className="hidden"
                              checked={isSelected}
                              onChange={() => toggleItem(getItemId(item))}
                            />
                          </label>
                        </div>
                        <button
                          onClick={() => onOpenDetails && onOpenDetails(item)}
                          className="focus:outline-none mb-3 xs:mb-0 relative"
                          title={item['product-title']}
                        >
                          {isInactive && isAdmin && (
                            <div className={`absolute top-0 left-0 right-0 ${currStatusConfig} text-[8px] font-bold py-0.5 text-center z-20 uppercase tracking-wider backdrop-blur-sm rounded-t-lg flex items-center justify-center gap-1 border-b`}>
                              <EyeOff className="w-2.5 h-2.5" />
                              {status}
                            </div>
                          )}
                          <img
                            src={item['image-url']}
                            alt={item['product-title']}
                            // Reduced image size for mobile
                            className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl group-hover:scale-110 transition-transform duration-500 border border-gray-100"
                            onError={(e) => {
                              const target = e.target;
                              target.src = 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=100';
                            }}
                          />
                        </button>

                        {/* Item Details and Controls */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between w-full">
                          <div className="mb-2">
                            <button
                              onClick={() => onOpenDetails && onOpenDetails(item)}
                              className="text-left text-sm sm:text-base font-semibold text-gray-900 hover:underline hover:text-primary-600 transition-all duration-300 w-full break-words block"
                              title={item['product-title']}
                            >
                              {item['product-title']}
                            </button>
                            {(() => {
                              const { price, oldPrice, discountPercent, promotionText } = getProductDisplayData(item);
                              return (
                                <div className="mt-1 flex flex-col gap-1">
                                  {promotionText && (
                                    <span className="inline-block bg-red-50 text-red-700 border border-red-100 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase w-fit tracking-wide shadow-sm">
                                      {promotionText}
                                    </span>
                                  )}
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-gray-900">₹{price.toLocaleString()}</span>
                                    {oldPrice > price && (
                                      <>
                                        <span className="text-gray-400 line-through text-xs">₹{oldPrice.toLocaleString()}</span>
                                        {discountPercent > 0 && (
                                          <span className="text-green-600 text-xs font-bold">{discountPercent}% OFF</span>
                                        )}
                                      </>
                                    )}
                                  </div>
                                  {item['bulk-discount-applied'] && (
                                    <div className="mt-1 flex items-center gap-1.5 animate-pulse">
                                      <span className="bg-gradient-to-r from-primary-600 to-primary-800 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                        <Tag size={10} className="fill-current" />
                                        Bulk Offer Applied
                                      </span>
                                      {item['bulk-offer-label'] && (
                                        <span className="text-[10px] font-medium text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded border border-primary-100">
                                          {item['bulk-offer-label']}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>

                          {/* Quantity Controls and Total Price - Bottom section on mobile */}
                          <div className="flex items-center justify-between mt-1 pt-2 border-t border-gray-100 xs:border-t-0 xs:pt-0">

                            {/* Quantity Controls */}
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => {
                                  if (item.quantity > 1) {
                                    onUpdateQuantity(index, item.quantity - 1);
                                  } else {
                                    onRemoveItem(index);
                                  }
                                }}
                                className={`p-1 sm:p-2 rounded-lg transition-all duration-300 group/btn ${item.quantity > 1 ? 'hover:bg-primary-50 hover:text-primary-600' : 'hover:bg-red-50 hover:text-red-500 text-gray-400'}`}
                                title={item.quantity > 1 ? "Decrease Quantity" : "Remove Item"}
                              >
                                {item.quantity > 1 ? <Minus className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                              </button>
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '') {
                                    onUpdateQuantity(index, '');
                                    return;
                                  }
                                  const parsed = parseInt(val, 10);
                                  if (isNaN(parsed)) return;
                                  const minQty = 1;
                                  const maxQty = item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity;
                                  const clamped = Math.max(minQty, maxQty != null ? Math.min(parsed, maxQty) : parsed);
                                  onUpdateQuantity(index, clamped);
                                }}
                                onBlur={() => {
                                  if (!item.quantity || Number(item.quantity) < 1) {
                                    onUpdateQuantity(index, 1);
                                  }
                                }}
                                className="w-12 sm:w-16 text-center px-1 py-1 sm:px-2 sm:py-1.5 text-sm font-bold border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
                              />
                              <button
                                onClick={() => {
                                  const maxQty = item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity;
                                  if (maxQty != null && item.quantity >= maxQty) {
                                    return;
                                  }
                                  onUpdateQuantity(index, item.quantity + 1);
                                }}
                                className={`p-1 sm:p-2 rounded-lg transition-all duration-500 group/btn ${(item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity) != null &&
                                  item.quantity >= (item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity)
                                  ? 'text-gray-300 cursor-not-allowed'
                                  : 'hover:bg-primary-50 hover:text-primary-600 hover:scale-110'
                                  }`}
                                disabled={(item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity) != null &&
                                  item.quantity >= (item?.raw?.inventory?.availableQuantity ?? item?.inventory?.availableQuantity)}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Total Price & Remove Button */}
                            <div className="flex items-center space-x-4">
                              <div className="text-sm sm:text-base font-bold text-gray-900 ml-4">
                                ₹{calculateItemTotal(item).toLocaleString()}
                              </div>
                              <button
                                onClick={() => onRemoveItem(index)}
                                className="p-1 sm:p-2 hover:bg-red-50 rounded-lg text-red-500 ml-2 hover:scale-110 hover:shadow-lg transition-all duration-300 group/btn"
                                title="Remove Item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {/* Summary */}
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 h-fit lg:sticky lg:top-20 animate-slide-in-left">
                {items.some(item => item['bulk-discount-applied']) && (
                  <div className="mb-4 p-3 bg-primary-50 border border-primary-200 rounded-lg animate-in fade-in slide-in-from-top-1">
                    <p className="text-sm text-primary-800 font-bold flex items-center gap-2">
                      <Tag size={14} /> Bulk Savings Unlocked!
                    </p>
                    <p className="text-xs text-primary-600 mt-1 pl-6">
                      Special bulk discounts have been applied to qualifying items in your cart. Only for you!
                    </p>
                  </div>
                )}
                <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-3">Order Summary</h2>
                <div className="space-y-2 text-sm sm:text-base">
                  <div className="flex justify-between text-gray-600"><span>Product Price</span><span>₹{subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between text-gray-600"><span>Handle Charge</span><span>{shipping === 0 ? <span className='text-green-600 font-medium'>Free</span> : `₹${shipping}`}</span></div>
                  <div className="flex justify-between text-gray-600"><span>Tax</span><span>₹{tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                  <div className="flex justify-between font-bold text-lg border-t pt-3"><span>Grand Total</span><span>₹{roundedTotal.toLocaleString()}</span></div>
                </div>
                <motion.button
                  onClick={() => onCheckout(selectedItems)}
                  disabled={selectedItems.length === 0}
                  whileHover={selectedItems.length > 0 ? { scale: 1.05 } : {}}
                  whileTap={selectedItems.length > 0 ? { scale: 0.95 } : {}}
                  className={`mt-6 w-full inline-block text-center py-3 sm:py-4 px-6 rounded-xl transition-all duration-500 font-bold text-base sm:text-lg shadow-xl hover:shadow-2xl group relative overflow-hidden ${selectedItems.length === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                    : 'bg-gradient-to-r from-primary-600 to-primary-700 text-white hover:from-primary-700 hover:to-primary-800'
                    }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-primary-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <span className="relative z-10">{isGuestUser ? 'Login to Checkout' : 'Proceed to Buy'}</span>
                  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                </motion.button>
              </div>
            </div>
          )
        }
      </div >
    </div >
  );
};

export default CartPage;