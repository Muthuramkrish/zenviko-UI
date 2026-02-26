import React from 'react';
import { Heart, ShoppingCart, Star, Zap, EyeOff, Trophy, PartyPopper, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StarRating from './StarRating';

const ProductCard = ({ product, onAddToCart, onAddToWishlist, isFavorite = false, onOpenDetails }) => {

  const { currentUser } = useAuth();
  const isAdmin = ['staff', 'admin', 'manager', 'superadmin'].includes(currentUser?.role);
  const status = product.status || 'active';
  const isInactive = status !== 'active';

  // Inventory check
  const isOutOfStock = (product?.raw?.inventory?.availableQuantity === 0 || product?.inventory?.availableQuantity === 0);

  // Status Color Configuration matches Admin Panel logic
  const statusConfig = {
    draft: {
      badge: "bg-yellow-100 text-yellow-800 border-yellow-200",
      ring: "ring-yellow-400",
      icon: "text-yellow-800"
    },
    inactive: {
      badge: "bg-orange-100 text-orange-800 border-orange-200",
      ring: "ring-orange-400",
      icon: "text-orange-800"
    },
    discontinued: {
      badge: "bg-red-100 text-red-800 border-red-200",
      ring: "ring-red-400",
      icon: "text-red-800"
    }
  };

  const currentStatusConfig = statusConfig[status] || statusConfig.inactive;

  const oldPrice = parseFloat(product['old-price']);
  const newPrice = parseFloat(product['new-price']);
  const discount = Math.round(((oldPrice - newPrice) / oldPrice) * 100);

  // Derive Best Seller status
  const rawData = product.raw || {};
  const isBestseller = [
    rawData.marketing_isBestseller,
    rawData.marketing?.isBestseller,
    product.marketing_isBestseller,
    // Add variations for case sensitivity just in case
    rawData.marketingIsBestseller,
    rawData.marketing?.marketing_isBestseller
  ].some(val => val === true || String(val).toUpperCase() === 'TRUE');

  return (
    <div
      className={`card-premium group relative h-full flex flex-col overflow-hidden cursor-pointer
        ${isInactive && isAdmin ? `ring-2 ${currentStatusConfig.ring} opacity-90` : ''}
        ${isOutOfStock ? 'opacity-80 hover:opacity-100 grayscale hover:grayscale-0' : ''}
      `}
      onClick={() => onOpenDetails?.(product)}
    >
      {isInactive && isAdmin && (
        <div className={`absolute top-0 left-0 right-0 ${currentStatusConfig.badge} text-[10px] xs:text-xs font-bold py-1 px-2 text-center z-30 uppercase tracking-wider flex items-center justify-center gap-1 border-b shadow-sm`}>
          <EyeOff className={`w-3 h-3 ${currentStatusConfig.icon}`} />
          {status} - Admin View
        </div>
      )}

      {/* Image Container with Enhanced Animations */}
      <div className="relative overflow-hidden h-40 xs:h-44 sm:h-48 2xl:h-56 3xl:h-64">
        <img
          src={product['image-url']}
          alt={product['product-title']}
          className={`w-full h-full object-cover transition-transform duration-700 
            ${isOutOfStock ? 'grayscale group-hover:scale-105' : 'group-hover:scale-110'}
          `}
          onError={(e) => {
            const target = e.target;
            target.src = 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=400';
          }}
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent group-hover:from-black/40 transition-all duration-500"></div>

        {/* Out of Stock Overlay - Professional Dark Blur with Premium Animation */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-[4px] z-20 flex items-center justify-center transition-all duration-500 group-hover:bg-gray-950/60">
            <div className="transform -rotate-12 group-hover:rotate-0 group-hover:scale-110 transition-all duration-500 ease-out">
              <div className="relative overflow-hidden border-2 border-white/50 px-6 py-2 rounded-lg bg-black/40 backdrop-blur-xl shadow-2xl group-hover:border-white/80 transition-colors">

                {/* Moving Shine Effect */}
                <div className="absolute inset-0 translate-x-[-100%] group-hover:animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"></div>

                <span className="relative z-10 font-black tracking-[0.2em] uppercase text-sm sm:text-base text-transparent bg-clip-text bg-gradient-to-r from-gray-200 via-white to-gray-200 animate-shine bg-[length:200%_auto]">
                  Sold Out
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Status/Badge Container - Top Left */}
        {!isOutOfStock && (
          <div className={`absolute ${isInactive && isAdmin ? 'top-8 xs:top-9' : 'top-2 xs:top-3'} left-2 xs:left-3 flex flex-col gap-1.5 z-20`}>

            {/* Best Seller Badge Removed - Moved to Title */}

            {/* Discount Badge with Animation */}
            {discount > 0 && (
              <div className="bg-[#E6F7F9] text-cyan-900 border border-cyan-100 px-2 xs:px-3 py-0.5 xs:py-1 rounded-full text-[10px] xs:text-xs font-bold shadow-sm animate-bounce w-fit">
                <span className="flex items-center space-x-0.5 xs:space-x-1">
                  <Zap className="w-2.5 h-2.5 xs:w-3 xs:h-3 fill-current" />
                  <span>{discount}% OFF</span>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Special Offer Badge */}
        {!isOutOfStock && product.raw?.marketing?.promotionText && (
          <div className="absolute bottom-2 xs:bottom-3 left-2 xs:left-3 right-2 xs:right-3 bg-gradient-to-r from-red-600/95 to-red-700/95 text-white px-2 xs:px-3 py-1.5 xs:py-2 rounded-lg text-[9px] xs:text-[10px] font-semibold truncate backdrop-blur-sm border border-white/20 shadow-sm">
            <span className="flex items-center space-x-0.5 xs:space-x-1">
              <Star className="w-2.5 h-2.5 xs:w-3 xs:h-3 text-yellow-300" />
              <span>{product.raw.marketing.promotionText}</span>
            </span>
          </div>
        )}

        {/* Wishlist Button */}
        <a
          href="#favorites"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAddToWishlist?.(product);
          }}
          className={`absolute top-2 xs:top-3 right-2 xs:right-3 p-2 xs:p-2.5 rounded-full shadow-lg transition-all duration-500 transform z-30 ${isFavorite
            ? 'bg-red-500 text-white scale-110 animate-pulse'
            : 'bg-white/90 backdrop-blur-sm text-gray-600 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 hover:scale-110'
            }`}
        >
          <Heart className={`w-3.5 h-3.5 xs:w-4 xs:h-4 transition-all duration-300 ${isFavorite ? 'fill-current scale-110' : 'group-hover:scale-110'}`} />
        </a>

        {/* Shimmer Effect (only for in-stock) */}
        {!isOutOfStock && (
          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
        )}
      </div>

      {/* Content with Enhanced Styling */}
      <div className="p-3 xs:p-4 sm:p-5 flex flex-col flex-1">
        <h3 className={`font-bold text-gray-800 mb-1.5 xs:mb-2 line-clamp-2 text-xs xs:text-sm transition-colors duration-300 
          ${isOutOfStock ? 'text-gray-500' : 'group-hover:text-primary-600'}`}>
          {product['product-title']}
        </h3>

        {/* Rating */}
        {/* Rating */}
        {(product.reviews?.averageRating > 0 || product.rating > 0) && (
          <div className="flex items-center gap-1 mb-2">
            <StarRating rating={product.reviews?.averageRating || product.rating || 0} size={3.5} />
            <span className="text-xs font-semibold text-gray-700">{(product.reviews?.averageRating || product.rating || 0).toFixed(1)}</span>
            <span className="text-xs text-gray-400">({product.reviews?.reviewCount || product.reviewCount || 0})</span>
          </div>
        )}

        {product.category && (
          <p className="text-[10px] xs:text-xs text-gray-500 mb-2 xs:mb-3 font-medium bg-gray-100 px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full inline-block w-fit">
            {product.category}
          </p>
        )}

        {/* Price with Enhanced Styling */}
        {!isOutOfStock ? (
          <div className="flex items-center justify-between mb-3 xs:mb-4 flex-wrap gap-1 xs:gap-2">
            <div className="flex items-center space-x-1.5 xs:space-x-2 flex-wrap">
              <span className="text-base xs:text-lg sm:text-xl 3xl:text-2xl font-bold text-primary-900 group-hover:text-primary-600 transition-colors duration-300">
                ₹{newPrice.toLocaleString()}
              </span>
              {oldPrice > newPrice && (
                <span className="text-xs xs:text-sm text-gray-500 line-through">
                  ₹{oldPrice.toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {oldPrice > newPrice && (
                <div className="text-[10px] xs:text-xs font-bold text-green-600 bg-green-100 px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full">
                  Save ₹{(oldPrice - newPrice).toLocaleString()}
                </div>
              )}
              {isBestseller && (
                <div className="relative group/trophy z-10">
                  <div className="bg-gradient-to-r from-amber-400 to-amber-500 text-white p-1.5 rounded-full shadow-sm flex items-center justify-center cursor-help">
                    <Trophy className="w-3.5 h-3.5 xs:w-4 xs:h-4" />
                  </div>

                  {/* Hover Tooltip - Congrats Paper Effect */}
                  <div className="absolute bottom-full right-0 mb-2 w-max invisible group-hover/trophy:visible opacity-0 group-hover/trophy:opacity-100 transition-all duration-300 transform group-hover/trophy:translate-y-0 translate-y-2 pointer-events-none">
                    <div className="bg-white text-gray-800 text-xs font-bold py-1.5 px-3 rounded-lg shadow-xl border border-amber-100 flex items-center gap-2 whitespace-nowrap relative overflow-hidden">
                      {/* Confetti Background Effect */}
                      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FFD700_1px,transparent_1px)] [background-size:8px_8px]"></div>

                      <PartyPopper className="w-4 h-4 text-amber-500 animate-bounce" />
                      <span className="bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent uppercase tracking-wider text-[10px]">
                        Best Seller
                      </span>
                    </div>
                    {/* Triangle Arrow */}
                    <div className="absolute -bottom-1 right-3 w-2 h-2 bg-white transform rotate-45 border-r border-b border-amber-100"></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mb-3 xs:mb-4 flex items-center space-x-2">
            <span className="text-gray-400 font-bold text-base line-through">₹{newPrice.toLocaleString()}</span>
            <span className="text-red-500 text-xs font-semibold bg-red-50 px-2 py-0.5 rounded-full">Unavailable</span>
          </div>
        )}

        {/* Add to Cart Button with Enhanced Animation */}
        {!isOutOfStock ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onAddToCart?.(product);
            }}
            className={`w-full btn-premium flex items-center justify-center space-x-2 text-sm mt-auto relative overflow-hidden group/btn`}
          >
            <div className={`absolute inset-0 bg-gradient-to-r from-primary-400 to-primary-600 transition-opacity duration-300 opacity-0 group-hover/btn:opacity-100`}></div>
            <ShoppingCart className="w-4 h-4 relative z-10 group-hover/btn:animate-bounce" />
            <span className="relative z-10">Add to Cart</span>
          </button>
        ) : (
          <button
            disabled
            onClick={(e) => {
              e.stopPropagation();
              // Optional: Trigger a toast or shake here if we weren't disabled
            }}
            className="w-full bg-gray-100 text-gray-400 py-2 xs:py-2.5 sm:py-3 px-3 xs:px-4 rounded-xl font-semibold text-xs xs:text-sm mt-auto cursor-not-allowed flex items-center justify-center min-h-[44px] border border-gray-200 group-hover:bg-gray-200 transition-colors"
          >
            <span className="group-hover:animate-shake inline-block" style={{ animationDuration: '0.4s' }}>Out of Stock</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductCard;
