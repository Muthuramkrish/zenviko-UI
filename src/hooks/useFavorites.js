import { useState } from 'react';
import {
  addToFavorites as apiAddToFavorites,
  removeFromFavorites as apiRemoveFromFavorites,
  clearFavorites as apiClearFavorites
} from '../api/user.js';

export const useFavorites = (currentUser, showToast, handleTokenExpired, setLoginState) => {
  const [favorites, setFavorites] = useState([]);

  const handleAddToWishlist = async (product) => {
    if (!currentUser) {
      showToast('Please login to add items to your wishlist.', 'warning');
      setLoginState('favorites');
      return;
    }

    try {
      const isAlreadyFavorite = favorites.find(fav =>
        fav['product-id'] === product['product-id'] ||
        fav['product-title'] === product['product-title']
      );

      if (isAlreadyFavorite) {
        const response = await apiRemoveFromFavorites(product['product-id']);
        setFavorites(response.favorites);
        showToast('Removed from wishlist.', 'info');
      } else {
        const response = await apiAddToFavorites(product);
        setFavorites(response.favorites);
        showToast('Added to wishlist.', 'success');
      }
    } catch (error) {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return;
      }

      showToast(error.message || 'Failed to update wishlist. Please try again.', 'warning');
    }
  };

  const handleClearFavorites = async () => {
    if (!currentUser) return;
    try {
      const response = await apiClearFavorites();
      setFavorites(response.favorites || []);
      showToast('Wishlist cleared.', 'success');
    } catch (error) {
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        handleTokenExpired();
        return;
      }
      showToast(error.message || 'Failed to clear wishlist.', 'warning');
    }
  };

  return {
    favorites,
    setFavorites,
    handleAddToWishlist,
    handleClearFavorites
  };
};