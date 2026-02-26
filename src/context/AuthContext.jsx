import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '../api/product.js';
import {
    getUserData,
    getCart,
    getFavorites,
    syncCart as apiSyncCart
} from '../api/user.js';
import { useToast } from './ToastContext';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const { success, error, warning, info } = useToast();

    const showToast = useCallback((message, type = 'info') => {
        if (type === 'success') success(message);
        else if (type === 'error') error(message);
        else if (type === 'warning') warning(message);
        else info(message);
    }, [success, error, warning, info]);

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const storedUser = localStorage.getItem('currentUser');
            if (!storedUser) return null;

            const parsedUser = JSON.parse(storedUser);

            if (!parsedUser.token || !parsedUser.email) {
                console.warn('Invalid user data in localStorage, clearing');
                localStorage.removeItem('currentUser');
                return null;
            }

            return parsedUser;
        } catch (error) {
            console.error('Error parsing stored user:', error);
            localStorage.removeItem('currentUser');
            return null;
        }
    });

    const [isLoadingUserData, setIsLoadingUserData] = useState(false);

    const isValidToken = (token) => {
        if (!token || typeof token !== 'string') return false;
        const parts = token.split('.');
        return parts.length === 3;
    };

    const isTokenExpired = (token) => {
        if (!token) return true;

        try {
            const parts = token.split('.');
            if (parts.length !== 3) return true;

            const payload = JSON.parse(atob(parts[1]));
            const currentTime = Date.now() / 1000;

            return payload.exp && payload.exp < currentTime;
        } catch (error) {
            console.warn('Error checking token expiration:', error);
            return true;
        }
    };

    // Update localStorage when currentUser changes
    useEffect(() => {
        if (currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        } else {
            localStorage.removeItem('currentUser');
        }
    }, [currentUser]);

    const handleTokenExpired = useCallback(async (isAdminUser) => {
        // If admin user, try to log the automatic logout
        if (isAdminUser) {
            try {
                const token = currentUser?.token;
                if (token) {
                    await fetch(`${API_BASE_URL}/api/admin/logout`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        }
                    }).catch(() => {
                        console.warn('Failed to log automatic logout');
                    });
                }
            } catch (error) {
                console.warn('Error logging automatic logout:', error);
            }
        }

        setCurrentUser(null);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentAdmin');

        return { shouldRedirect: true };
    }, [currentUser?.token]);

    const refreshUser = useCallback(async () => {
        if (!currentUser?.token) return;

        try {
            const response = await getUserData();
            // Backend returns structure: { success: true, user: { ... }, cart: [], favorites: [] }
            // We need to extract the 'user' object from this response
            const fetchedUser = response.user || response;

            if (fetchedUser) {
                // Ensure we are merging the actual user fields (role, permissions) 
                // and keeping the existing token
                setCurrentUser(prev => ({
                    ...prev,
                    ...fetchedUser,
                    token: prev.token
                }));
            }
        } catch (error) {
            console.error('Failed to refresh user profile:', error);
            if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
                setCurrentUser(null);
                localStorage.removeItem('currentUser');
            }
        }
    }, [currentUser?.token]);

    // ✅ FORCE REFRESH ON MOUNT/RELOAD: Ensure we have latest role/permissions
    useEffect(() => {
        if (currentUser?.token) {
            refreshUser();
        }
    }, [refreshUser]); // Check dependencies carefully to avoid loops, refreshUser depends on token

    const loadUserData = useCallback(async (setCartItems, setFavorites) => {
        if (!currentUser?.token || !isValidToken(currentUser.token)) {
            console.warn('No valid token available for loading user data');
            return;
        }

        try {
            setIsLoadingUserData(true);

            // Also refresh user profile here alongside data
            await refreshUser();

            try {
                const userData = await getUserData();
                if (userData.cart) setCartItems(userData.cart);
                if (userData.favorites) setFavorites(userData.favorites);
            } catch (error) {
                if (error.message?.includes('401') || error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
                    console.warn('Authentication error, clearing user session:', error.message);
                    return { tokenExpired: true };
                }

                const [cartResponse, favoritesResponse] = await Promise.allSettled([
                    getCart().catch(err => {
                        if (err.message?.includes('401') || err.message?.includes('Unauthorized')) {
                            throw err;
                        }
                        return { cart: [] };
                    }),
                    getFavorites().catch(err => {
                        if (err.message?.includes('401') || err.message?.includes('Unauthorized')) {
                            throw err;
                        }
                        return { favorites: [] };
                    })
                ]);

                if (cartResponse.status === 'fulfilled' && cartResponse.value?.cart) {
                    setCartItems(cartResponse.value.cart);
                }

                if (favoritesResponse.status === 'fulfilled' && favoritesResponse.value?.favorites) {
                    setFavorites(favoritesResponse.value.favorites);
                }

                if (cartResponse.status === 'rejected' || favoritesResponse.status === 'rejected') {
                    const authError = [cartResponse.reason, favoritesResponse.reason]
                        .find(err => err?.message?.includes('401') || err?.message?.includes('Unauthorized'));
                    if (authError) {
                        console.warn('Authentication error in fallback calls:', authError.message);
                        return { tokenExpired: true };
                    }
                }
            }
        } catch (error) {
            console.error('Error loading user data:', error);

            if (error.message?.includes('401') || error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
                return { tokenExpired: true };
            }
        } finally {
            setIsLoadingUserData(false);
        }

        return { tokenExpired: false };
    }, [currentUser?.token, refreshUser]);

    const handleLogout = useCallback(async (isAdminUser) => {
        if (isAdminUser) {
            try {
                const { adminLogoutWithLog } = await import('../api/admin.js');
                await adminLogoutWithLog();
            } catch (error) {
                console.error('Failed to log admin logout:', error);
            }
        }

        setCurrentUser(null);
        localStorage.removeItem('currentUser');

        return { success: true };
    }, []);

    const syncGuestCart = useCallback(async (guestCartItems) => {
        if (guestCartItems.length > 0) {
            try {
                const response = await apiSyncCart(guestCartItems);
                showToast(`${guestCartItems.length} items from your cart have been synced.`, 'success');
                return response.cart;
            } catch (error) {
                showToast('Some cart items could not be synced. Please check your cart.', 'warning');
                return null;
            }
        }
        return null;
    }, [showToast]);

    return (
        <AuthContext.Provider value={{
            currentUser,
            setCurrentUser,
            refreshUser, // Expose this
            isLoadingUserData,
            isValidToken,
            isTokenExpired,
            handleTokenExpired,
            loadUserData,
            handleLogout,
            syncGuestCart
        }}>
            {children}
        </AuthContext.Provider>
    );
};
