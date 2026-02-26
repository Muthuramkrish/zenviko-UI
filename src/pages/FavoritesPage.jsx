import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Trash2, ShoppingCart, Heart, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProductDisplayData } from '../utils/cartUtils';
const FavoritesPage = ({ favorites = [], onBack, onAddToCart, onAddToWishlist, onOpenDetails, onClearFavorites }) => {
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

  const totalValue = favorites.reduce((sum, item) => {
    const { price } = getProductDisplayData(item);
    return sum + price;
  }, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Enhanced Header - Matching CartPage */}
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
            <h1 className="absolute left-1/2 -translate-x-1/2 text-base sm:text-lg font-semibold text-gray-900 text-center truncate px-2 w-auto max-w-[60%]">My Wishlist</h1>
            {favorites.length > 1 && onClearFavorites && (
              <button
                onClick={() => onClearFavorites()}
                className="flex items-center justify-center sm:justify-start text-gray-600 hover:text-red-600 transition-all duration-500 text-sm md:text-base hover:scale-105 group bg-white/50 backdrop-blur-sm rounded-xl px-2 py-2 sm:px-4 hover:bg-red-50/80 hover:shadow-lg border border-gray-200/50 hover:border-red-200 min-w-[40px] sm:min-w-fit"
              >
                <Trash2 className="w-5 h-5 sm:mr-2 group-hover:scale-110 group-hover:animate-bounce transition-all duration-300" />
                <span className="hidden sm:inline font-medium">Clear Wishlist</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8">
        {favorites.length === 0 ? (
          <motion.div
            className="text-center py-16"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-2">Your wishlist is empty</p>
            <p className="text-gray-400 text-sm">Save items you want to buy later</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:gap-8 overflow-y-auto">
            {/* Items List */}
            <motion.div
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ staggerChildren: 0.1 }}
            >
              <AnimatePresence>
                {favorites.map((product, index) => {
                  const status = product.raw?.status || product.status || 'active';
                  const isInactive = status !== 'active';
                  const statusConfig = {
                    draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
                    inactive: "bg-orange-100 text-orange-800 border-orange-200",
                    discontinued: "bg-red-100 text-red-800 border-red-200"
                  };
                  const currStatusConfig = statusConfig[status] || statusConfig.inactive;

                  return (
                    <motion.div
                      key={product['product-id'] || product['product-title'] || index}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex flex-col xs:flex-row xs:items-start space-x-0 xs:space-x-4 p-4 sm:p-6 bg-white rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-500 group"
                    >
                      <button
                        onClick={() => onOpenDetails && onOpenDetails(product)}
                        className="focus:outline-none mb-3 xs:mb-0 relative"
                        title={product['product-title']}
                      >
                        {isInactive && isAdmin && (
                          <div className={`absolute top-0 left-0 right-0 ${currStatusConfig} text-[8px] font-bold py-0.5 text-center z-20 uppercase tracking-wider backdrop-blur-sm rounded-t-lg flex items-center justify-center gap-1 border-b`}>
                            <EyeOff className="w-2.5 h-2.5" />
                            {status}
                          </div>
                        )}
                        <img
                          src={product['image-url']}
                          alt={product['product-title']}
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
                            onClick={() => onOpenDetails && onOpenDetails(product)}
                            className="text-left text-sm sm:text-base font-semibold text-gray-900 hover:underline hover:text-primary-600 transition-all duration-300 w-full break-words block"
                            title={product['product-title']}
                          >
                            {product['product-title']}
                          </button>
                          {(() => {
                            const { price, oldPrice, discountPercent, promotionText } = getProductDisplayData(product);
                            return (
                              <div className="mt-1 flex flex-col gap-1">
                                {promotionText && (
                                  <span className="inline-block bg-primary-100 text-primary-700 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase w-fit">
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
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex items-center justify-between mt-1 pt-2 border-t border-gray-100 xs:border-t-0 xs:pt-0">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onAddToCart(product, 1);
                            }}
                            className="flex items-center px-3 py-1.5 sm:px-4 sm:py-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors text-xs sm:text-sm font-medium"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                            Add to Cart
                          </motion.button>

                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onAddToWishlist(product);
                            }}
                            className="p-1.5 sm:p-2 hover:bg-red-50 rounded-lg text-red-500 ml-2 shadow-sm hover:shadow-md transition-all duration-300 group/btn"
                            title="Remove from Wishlist"
                          >
                            <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FavoritesPage;
