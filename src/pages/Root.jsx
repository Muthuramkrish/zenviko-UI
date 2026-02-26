import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import Header from '../components/Header';
import Home from './Home';
import CartPage from './CartPage';
import CheckoutPage from './CheckoutPage';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard.jsx';
import LoginPage from './LoginPage';
import CategoryListPage from './CategoryListPage';
import ProductDetailsPage from './ProductDetailsPage';
import FavoritesPage from './FavoritesPage';
import About from './About';
import Contact from './Contact';
import HelpCenter from './HelpCenter';
import Returns from './Returns';
import ShippingInfo from './ShippingInfo';
import TrackOrder from './TrackOrder';
import Warranty from './Warranty';
import TermsOfService from './TermsOfService';
import PrivacyPolicy from './PrivacyPolicy';
import OrdersPage from './OrdersPage';
import LoadingPage from '../components/LoadingPage';
import AddressesPage from './AddressesPage';
import MyCompanyDetailsPage from './MyCompanyDetailsPage';
import NotificationsPage from './NotificationsPage';


// Admin Panel Imports
import AdminLayout from '../admin/AdminLayout';
import AdminDashboard from '../admin/AdminDashboard';
import AdminOrders from '../admin/AdminOrders';
import AdminProducts from '../admin/AdminProducts';
import AdminDiscount from '../admin/AdminDiscount';
import AdminUsers from '../admin/AdminUsers';
import AdminCustomers from '../admin/AdminCustomers';
import AdminReports from '../admin/AdminReports';
import AdminLog from '../admin/AdminLog';
import AdminFileManager from '../admin/AdminFileManager';
import AdminReviews from '../admin/AdminReviews';
import AdminVendors from '../admin/AdminVendors';

// Custom Hooks
import { useAuth } from '../context/AuthContext';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { useProducts } from '../hooks/useProducts';
import { useNavigation } from '../hooks/useNavigation';

// Utilities
import {
  isAdminUser,
  hasPermission,
  getUserRoleDisplay,
  getAvailableAdminPages,
  ROLE_PERMISSIONS
} from '../utils/permissions';
import { getUserData } from '../api/user';

import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';

function Root() {
  const { success, error, warning, info } = useToast();
  const { fetchNotifications } = useNotifications();

  const showToast = (message, type = 'info', durationMs = 2500) => {
    if (type === 'success') success(message);
    else if (type === 'error') error(message);
    else if (type === 'warning') warning(message);
    else info(message);
  };

  // Auth hook
  const {
    currentUser,
    setCurrentUser,
    isLoadingUserData,
    handleTokenExpired: baseHandleTokenExpired,
    loadUserData,
    handleLogout: baseHandleLogout,
    syncGuestCart,
    isTokenExpired
  } = useAuth();

  const isRestrictedAdmin = currentUser && currentUser.role !== 'customer';

  // Products hook
  const {
    products,
    filteredProducts,
    isLoading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    subcategories,
    menuTree,
    reloadProducts
  } = useProducts(currentUser, isAdminUser(currentUser));

  // Local state for header input (decoupled from page filtering)
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [checkoutItems, setCheckoutItems] = useState([]);

  // Lifted state for CartPage to preserve selection on navigation
  const [cartUnselectedIds, setCartUnselectedIds] = useState(new Set());

  // Navigation hook
  const {
    showCartPage,
    showCheckoutPage,
    isLoginOpen,
    showFavoritesPage,
    showCategoryList,
    selectedCategoryForList,
    selectedProduct,
    showProductDetailsPage,
    showAboutPage,
    showContactPage,

    showAddressesPage,
    showHelpCenterPage,
    showReturnsPage,
    showShippingInfoPage,
    showTrackOrderPage,
    showWarrantyPage,
    showTermsOfServicePage,
    showPrivacyPolicyPage,
    showOrdersPage,
    showNotificationsPage,
    previousPage,
    initialCategoryFilters,
    postLoginTarget,
    showAdminPanel,
    adminCurrentPage,
    setShowCartPage,
    setShowCheckoutPage,
    setIsLoginOpen,
    setShowFavoritesPage,
    setShowCategoryList,
    setSelectedCategoryForList,
    setSelectedProduct,
    setShowProductDetailsPage,
    setShowAboutPage,
    setShowContactPage,

    setShowAddressesPage,
    showCompanyAddressesPage, // Destructured
    setShowCompanyAddressesPage, // Destructured
    setShowOrdersPage,
    setPreviousPage,
    setPostLoginTarget,
    setShowAdminPanel,
    setAdminCurrentPage,
    slugify,
    scrollToTop,
    setHash,
    handleBackNavigation
  } = useNavigation(products, currentUser, showToast);

  // Wrapper to handle token expiration with UI updates
  const handleTokenExpired = async () => {
    const result = await baseHandleTokenExpired(isAdminUser(currentUser));

    if (result.shouldRedirect) {
      setCartItems([]);
      setFavorites([]);

      if (!isLoginOpen && (showCartPage || showFavoritesPage || showCheckoutPage)) {
        showToast('Your session has expired. Please login again.', 'warning');
        setShowCartPage(false);
        setShowFavoritesPage(false);
        setShowCheckoutPage(false);
        setHash('home');
        scrollToTop();
      }
    }
  };

  // Cart hook
  const {
    cartItems,
    setCartItems,
    handleAddToCart,
    handleUpdateQuantity,
    handleRemoveItem,
    handleRemoveItems,
    handleClearCart,
    getTotalCartItems
  } = useCart(currentUser, showToast, handleTokenExpired);

  // Favorites hook with login state setter
  const setLoginState = (target) => {
    setPostLoginTarget(target);
    setIsLoginOpen(true);
    setHash('login');
    scrollToTop();
  };

  const {
    favorites,
    setFavorites,
    handleAddToWishlist,
    handleClearFavorites
  } = useFavorites(currentUser, showToast, handleTokenExpired, setLoginState);

  useEffect(() => {
    if (showAdminPanel && adminCurrentPage === 'dashboard' && currentUser) {
      const canViewDashboard = hasPermission(currentUser, 'canViewDashboard');
      if (!canViewDashboard) {
        const available = getAvailableAdminPages(currentUser);
        if (available.length > 0) {
          console.log('Redirecting from restricted dashboard to:', available[0].id);
          setAdminCurrentPage(available[0].id);
          setHash(`admin/${available[0].id}`);
        }
      }
    }
  }, [showAdminPanel, adminCurrentPage, currentUser]);

  // Load user data when token changes
  useEffect(() => {
    if (currentUser?.token) {
      if (isTokenExpired(currentUser.token)) {
        console.warn('Token has expired, clearing session');
        handleTokenExpired();
        return;
      }

      (async () => {
        const result = await loadUserData(setCartItems, setFavorites);
        if (result?.tokenExpired) {
          handleTokenExpired();
        }
      })();
    } else {
      setFavorites([]);
    }
  }, [currentUser?.token]);

  // Navigation handlers
  const handleLoginSuccess = async (userResponse) => {
    let user = {
      fullName: userResponse.fullName,
      email: userResponse.email,
      token: userResponse.token,
      role: userResponse.role,
      permissions: userResponse.permissions || null
    };

    // Fix for Custom Roles: Ensure we have permissions before routing
    // If the role is not one of our standard defined roles, it's a custom dynamic role
    const isCustomRole = !ROLE_PERMISSIONS[user.role];

    // If admin but missing permissions (or custom role), fetch full profile to be safe
    if (user.role !== 'customer' && (!user.permissions || isCustomRole)) {
      try {
        // Store token first so getUserData can access it
        localStorage.setItem('currentUser', JSON.stringify(user));

        const fullProfile = await getUserData().catch(() => null);
        if (fullProfile && fullProfile.permissions) {
          user.permissions = fullProfile.permissions;
          console.log('✅ Enriched user permissions for custom role:', user.role);

          // Update localStorage with enriched data
          localStorage.setItem('currentUser', JSON.stringify(user));
        }
      } catch (e) {
        console.warn('Could not fetch full profile for permission check', e);
      }
    }

    setCurrentUser(user);
    setIsLoginOpen(false);
    await reloadProducts();

    // Force notification sync after context update
    setTimeout(() => {
      fetchNotifications();
    }, 500);

    // Determine if user is admin (any non-customer role)
    const isAdmin = user.role !== 'customer';

    if (isAdmin) {
      if (userResponse.favorites) setFavorites(userResponse.favorites);
      if (userResponse.cart) setCartItems(userResponse.cart);

      try {
        localStorage.removeItem(`favorites:${user.email}`);
        localStorage.removeItem(`cart:${user.email}`);
        localStorage.removeItem('guestCart');
        localStorage.removeItem('favorites');
      } catch (error) {
        console.error('Error clearing localStorage:', error);
      }

      setShowAdminPanel(true);
      const availablePages = getAvailableAdminPages(user);
      const canAccessDashboard = hasPermission(user, 'canViewDashboard');

      let initialPage = 'dashboard';
      let initialHash = 'admin/dashboard';

      if (!canAccessDashboard && availablePages.length > 0) {
        initialPage = availablePages[0].id;
        initialHash = `admin/${initialPage}`;
        showToast(`Welcome! Redirected to ${availablePages[0].label}.`, 'info');
      } else if (!canAccessDashboard && availablePages.length === 0) {
        showToast('You do not have access to any admin pages.', 'warning');
        setShowAdminPanel(false);
        setHash('home');
        scrollToTop();
        return;
      }

      setAdminCurrentPage(initialPage);
      setPostLoginTarget(null);

      setTimeout(() => {
        setHash(initialHash);
        scrollToTop();
      }, 100);
      return;
    }

    // Regular customer login continues below
    const guestCartItems = [...cartItems];

    if (userResponse.favorites) setFavorites(userResponse.favorites);
    if (userResponse.cart) setCartItems(userResponse.cart);

    if (guestCartItems.length > 0) {
      const syncedCart = await syncGuestCart(guestCartItems);
      if (syncedCart) setCartItems(syncedCart);
    }

    try {
      localStorage.removeItem(`favorites:${user.email}`);
      localStorage.removeItem(`cart:${user.email}`);
      localStorage.removeItem('guestCart');
      localStorage.removeItem('favorites');
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }

    // Handle post-login targets
    const targetMap = {
      checkout: () => { setShowCheckoutPage(true); setHash('checkout'); },
      favorites: () => { setShowFavoritesPage(true); setHash('favorites'); },
      cart: () => { setShowCartPage(true); setHash('cart'); },
      orders: () => { setShowOrdersPage(true); setHash('orders'); },
      addresses: () => { setShowAddressesPage(true); setHash('addresses'); },
      'company-details': () => { setShowCompanyAddressesPage(true); setHash('company-details'); },
      'vendor/dashboard': () => { setShowAdminPanel(true); setHash('admin/dashboard'); }
    };

    if (postLoginTarget && targetMap[postLoginTarget]) {
      targetMap[postLoginTarget]();
      setPostLoginTarget(null);
      scrollToTop();
      return;
    }

    if (user.role === 'vendor') {
      setShowAdminPanel(true);
      setHash('admin/dashboard');
      scrollToTop();
      return;
    }

    setPostLoginTarget(null);
    setHash('home');
    scrollToTop();
  };

  const handleLogout = async () => {
    await baseHandleLogout(isAdminUser(currentUser));

    setCartItems([]);
    setFavorites([]);
    await reloadProducts();

    if (showFavoritesPage) setShowFavoritesPage(false);
    if (showCheckoutPage) setShowCheckoutPage(false);
    if (showOrdersPage) setShowOrdersPage(false);
    if (showAdminPanel) setShowAdminPanel(false);

    setHash('home');
    scrollToTop();
  };

  // Other handlers
  const handleCheckout = (itemsToCheckout) => {
    if (Array.isArray(itemsToCheckout) && itemsToCheckout.length > 0) {
      setCheckoutItems(itemsToCheckout);
    } else {
      setCheckoutItems([]);
    }

    if (currentUser) {
      setShowCheckoutPage(true);
      setHash('checkout');
      scrollToTop();
    } else {
      setPostLoginTarget('checkout');
      setIsLoginOpen(true);
      setHash('login');
      scrollToTop();
    }
  };

  const handleCartClick = () => {
    setShowCartPage(true);
    setHash('cart');
    scrollToTop();
  };

  const handleOrderComplete = async () => {
    if (!currentUser) {
      showToast('Please login to complete order.', 'warning');
      return;
    }

    let result;
    if (checkoutItems.length > 0) {
      // Identify indices of items to remove
      const indicesToRemove = checkoutItems.map(cItem =>
        cartItems.findIndex(item =>
          (item['product-id'] === cItem['product-id']) ||
          (item['product-title'] === cItem['product-title'])
        )
      ).filter(index => index !== -1);

      if (indicesToRemove.length > 0) {
        await handleRemoveItems(indicesToRemove);
        result = { success: true };
      } else {
        result = { success: true }; // Already removed?
      }
      setCheckoutItems([]);
    } else {
      result = await handleClearCart();
    }

    if (result && result.success) {
      setShowCheckoutPage(false);
      setHash('home');
      scrollToTop();
    }
  };

  const handleOpenProductDetailsPage = (product) => {
    if (showCartPage) {
      setPreviousPage('cart');
    } else if (showFavoritesPage) {
      setPreviousPage('favorites');
    } else if (showCategoryList) {
      setPreviousPage('category');
    } else {
      setPreviousPage('home');
    }

    setSelectedProduct(product);
    setShowProductDetailsPage(true);

    // Robust ID extraction (handles mapped and raw products)
    const productId = product['product-id'] ||
      product.raw?.identifiers?.productId ||
      product.raw?._id ||
      product.raw?.id ||
      product.id ||
      product._id ||
      '';

    // Robust Title/Slug extraction
    const title = product['product-title'] ||
      product.title ||
      product.characteristics?.title ||
      product.raw?.characteristics?.title ||
      '';

    const productSlug = product.identifiers?.slug ||
      product.raw?.identifiers?.slug ||
      slugify(title);

    // Robust Category extraction
    const cat = product.category ||
      product.raw?.anchor?.category ||
      product.anchor?.category ||
      'general';

    const productCategory = slugify(cat);
    setHash(`product/${productCategory}/${productId}/${productSlug}`);
    scrollToTop();
  };

  const handleCategorySelect = (category) => {
    setPreviousPage('home');
    setSelectedCategoryForList(category);
    setShowCategoryList(true);
    setSearchQuery('');
    setSelectedCategory('');
    setHash(`category/${encodeURIComponent(slugify(category))}`);
    scrollToTop();
  };

  const handleNavigateTaxonomy = (level, value, subSubcategory) => {
    const allowed = new Set(['category', 'subcategory', 'sub-subcategory']);
    if (!allowed.has(level) || !value) return;
    setPreviousPage('home');
    setSearchQuery(''); // Clear global search query to prevent double filtering

    let targetHash;

    // FIX: Directly navigate to 'sub-subcategory' if the parameter is provided (e.g., from mobile menu).
    if (level === 'subcategory' && subSubcategory) {
      // Navigate using the subSubcategory name for the hash
      targetHash = `sub-subcategory/${encodeURIComponent(slugify(subSubcategory))}`;
      // This localStorage item is needed for the CategoryListPage to know which filter to apply
      try {
        localStorage.setItem(`lastSubSubcategory:${slugify(value)}`, subSubcategory);
      } catch (e) { }
    } else if (level === 'subcategory') {
      targetHash = `subcategory/${encodeURIComponent(slugify(value))}`;
    } else if (level === 'category') {
      targetHash = `category/${encodeURIComponent(slugify(value))}`;
    } else if (level === 'sub-subcategory') {
      targetHash = `sub-subcategory/${encodeURIComponent(slugify(value))}`;
    } else {
      targetHash = `${level}/${encodeURIComponent(slugify(value))}`;
    }

    setHash(targetHash);
    scrollToTop();
  };

  // Admin panel navigation
  const handleAdminNavigation = (page) => {
    if (page === 'home') {
      setShowAdminPanel(false);
      setHash('home');
      scrollToTop();
      return;
    }

    if (!currentUser || !isAdminUser(currentUser)) {
      showToast('You must be an admin to access this page.', 'warning');
      return;
    }

    const availablePages = getAvailableAdminPages(currentUser);
    const hasAccess = availablePages.some(p => p.id === page);

    if (page === 'dashboard' && !hasPermission(currentUser, 'canViewDashboard')) {
      // If user tries to go to dashboard but lacks permission, redirect to their first available page
      if (availablePages.length > 0) {
        const firstPage = availablePages[0];
        setAdminCurrentPage(firstPage.id);
        setHash(`admin/${firstPage.id}`);
        // showToast(`Redirecting to ${firstPage.label}...`, 'info'); // Optional noise reduction
        return;
      }

      showToast('You do not have permission to view the Dashboard.', 'warning');
      return;
    }

    if (!hasAccess && page !== 'dashboard') {
      showToast('You do not have permission to access this page.', 'warning');
      return;
    }

    setAdminCurrentPage(page);
    setHash(`admin/${page}`);
  };

  // Render admin content
  const renderAdminContent = () => {
    const renderAccessDenied = (pageName) => (
      <div className="flex items-center justify-center h-64">
        <div className="text-center max-w-md p-6 bg-red-50 rounded-xl border border-red-200">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">
            You don't have permission to {pageName}.
          </p>
          <p className="text-sm text-gray-500">
            Your role: <span className="font-semibold">{getUserRoleDisplay(currentUser?.role)}</span>
          </p>
        </div>
      </div>
    );

    const checkPermission = (permission, pageName) => {
      if (!hasPermission(currentUser, permission)) {
        return renderAccessDenied(pageName);
      }
      return null;
    };

    const checkRole = (allowedRoles, pageName) => {
      if (!allowedRoles.includes(currentUser?.role)) {
        return renderAccessDenied(pageName);
      }
      return null;
    };

    switch (adminCurrentPage) {
      case 'notifications':
        return <NotificationsPage isAdmin={true} onBack={() => {
          // For admin, back means dashboard or previous admin page
          handleAdminNavigation('dashboard');
        }} />;

      case 'orders':
        const ordersError = checkPermission('canManageOrders', 'manage orders');
        if (ordersError) return ordersError;
        return <AdminOrders currentUser={currentUser} />;



      case 'products':
        const productsError = checkPermission('canManageProducts', 'manage products');
        if (productsError) return productsError;
        return <AdminProducts />;

      case 'discounts':
        const discountError = checkPermission('canManageDiscounts', 'manage discounts');
        if (discountError) return discountError;
        return <AdminDiscount />;

      case 'gallery':
        const galleryError = checkPermission('canManageGallery', 'manage gallery');
        if (galleryError) return galleryError;
        return <AdminFileManager />;

      case 'reviews':
        const reviewsError = checkPermission('canManageReviews', 'manage reviews');
        if (reviewsError) return reviewsError;
        return <AdminReviews onNavigateToProduct={(product) => {
          handleOpenProductDetailsPage(product);
          setShowAdminPanel(false);
        }} />;

      case 'users':
        const usersError = checkPermission('canManageUsers', 'manage users');
        if (usersError) return usersError;
        return <AdminUsers />;

      case 'vendors':
        const vendorsError = checkPermission('canManageVendors', 'manage vendors');
        if (vendorsError) return vendorsError;
        return <AdminVendors />;

      case 'customers':
        const customersError = checkPermission('canManageCustomers', 'view customers');
        if (customersError) return customersError;
        return <AdminCustomers />;

      case 'reports':
        const reportsError = checkPermission('canViewReports', 'view reports');
        if (reportsError) return reportsError;
        return <AdminReports />;

      case 'logs':
        const logsError = checkPermission('canViewLogs', 'view activity logs');
        if (logsError) return logsError;
        return <AdminLog />;

      case 'dashboard':
      default:
        // Use permissions for dashboard access
        if (!hasPermission(currentUser, 'canViewDashboard')) {
          // Note: The useEffect at the top level handles automatic redirection to the first available page.
          // If we reach this render, it means redirection hasn't happened yet or user has NO pages.

          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-center max-w-md p-6 bg-yellow-50 rounded-xl border border-yellow-200">
                <div className="text-6xl mb-4">⚠️</div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Restricted Access</h2>
                <p className="text-gray-600 mb-4">
                  You have logged in as <span className="font-semibold">{getUserRoleDisplay(currentUser?.role)}</span>,<br />
                  but you do not have permission to view the main Dashboard.
                </p>
                <p className="text-sm text-gray-500">
                  Please use the sidebar menu to navigate to your permitted pages.
                </p>
              </div>
            </div>
          );
        }
        return <AdminDashboard onNavigate={handleAdminNavigation} currentUser={currentUser} />;
    }
  };

  const getGridTitle = () => {
    if (searchQuery) return `Search Results for "${searchQuery}"`;
    if (selectedCategory) return selectedCategory;
    return 'Featured Products';
  };

  const filteredCategoryListProducts = useMemo(() => {
    const localSlugify = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const target = localSlugify(selectedCategoryForList || '');

    return products.filter(product => {
      const p = product.raw || {};
      const a = p.anchor || {};
      const matchesCategory = product.category && localSlugify(product.category) === target;
      const matchesTopCategory = a.category && localSlugify(a.category) === target;
      const matchesSubcategory = localSlugify(a.subcategory || '') === target;
      const matchesSubSubcategory = localSlugify(a.subSubcategory || '') === target;
      const matchesBrand = localSlugify(a.brand || '') === target;
      const matchesManufacturer = localSlugify(a.manufacturer || '') === target;
      const matchesProductType = localSlugify(a.productType || '') === target;
      return matchesCategory || matchesTopCategory || matchesSubcategory ||
        matchesSubSubcategory || matchesBrand || matchesManufacturer || matchesProductType;
    });
  }, [products, selectedCategoryForList]);

  return (
    <div className="min-h-screen bg-gray-50">


      {isLoading ? (
        <LoadingPage
          message="Loading your electrical store..."
          showProgress={false}
        />
      ) : showAdminPanel ? (
        <AdminLayout
          currentPage={adminCurrentPage}
          onNavigate={handleAdminNavigation}
          onLogout={handleLogout}
          currentUser={currentUser}
          availablePages={getAvailableAdminPages(currentUser)}
          userRoleDisplay={getUserRoleDisplay(currentUser?.role)}
        >
          {renderAdminContent()}
        </AdminLayout>
      ) : (
        <>
          {!isLoginOpen && (
            <Header
              cartItemCount={getTotalCartItems()}
              favoritesCount={favorites.length}
              onCartClick={handleCartClick}
              // Only update local input, do not filter page yet
              onSearchChange={(query) => {
                setLocalSearchQuery(query);
              }}
              // Trigger page filtering on submit (Enter or View All)
              onSearchSubmit={(query) => {
                setSearchQuery(query);
                if (query.trim()) {
                  // If on Category List Page, keep it open and only filter there
                  if (showCategoryList) {
                    setShowProductDetailsPage(false);
                    // Do not close CategoryList
                  } else {
                    // Global Search: Redirect to CategoryListPage with search results
                    setShowProductDetailsPage(false);
                    setShowCategoryList(true); // Enable CategoryListPage
                    setSelectedCategoryForList(''); // Clear specific category context
                    setShowCartPage(false);
                    setShowCheckoutPage(false);
                    setShowFavoritesPage(false);
                    setShowOrdersPage(false);
                    setShowAddressesPage(false);
                    setShowCompanyAddressesPage(false);
                    setShowAboutPage(false);
                    setShowContactPage(false);
                    setShowHelpCenterPage(false);
                    setShowReturnsPage(false);
                    setShowShippingInfoPage(false);
                    setShowTrackOrderPage(false);
                    setShowWarrantyPage(false);
                    setShowTermsOfServicePage(false);
                    setShowPrivacyPolicyPage(false);
                    setShowNotificationsPage(false);
                    setPreviousPage('home');
                    scrollToTop();
                  }
                }
              }}
              searchQuery={localSearchQuery}
              onLoginClick={() => setLoginState(null)}
              onLogout={handleLogout}
              onFavoritesClick={() => {
                if (!currentUser) {
                  setLoginState('favorites');
                } else {
                  setShowFavoritesPage(true);
                  setHash('favorites');
                  scrollToTop();
                }
              }}
              onOrdersClick={() => {
                if (!currentUser) {
                  setLoginState('orders');
                } else {
                  setShowOrdersPage(true);
                  setHash('orders');
                  scrollToTop();
                }
              }}

              onLogoClick={() => {
                setSearchQuery('');
                setLocalSearchQuery('');
                setSelectedCategory('');
                setHash('home');
                scrollToTop();
              }}
              onHomeClick={() => {
                setSearchQuery('');
                setLocalSearchQuery('');
                setSelectedCategory('');
                setHash('home');
                scrollToTop();
              }}
              onAboutClick={() => { setShowAboutPage(true); setHash('about'); scrollToTop(); }}
              onContactClick={() => { setShowContactPage(true); setHash('contact'); scrollToTop(); }}
              onAddressesClick={() => {
                if (!currentUser) {
                  setLoginState('addresses');
                } else {
                  setShowAddressesPage(true);
                  setHash('addresses');
                  scrollToTop();
                }
              }}
              onCompanyDetailsClick={() => {
                if (!currentUser) {
                  setLoginState('company-details');
                } else {
                  setShowCompanyAddressesPage(true);
                  setHash('company-details');
                  scrollToTop();
                }
              }}
              menuTree={menuTree}
              onNavigateTaxonomy={handleNavigateTaxonomy}
              isLoggedIn={!!currentUser}
              currentUser={currentUser || undefined}
              onAdminClick={() => setHash('admin')}
              allProducts={products}
            />
          )}

          <main className="pt-14 min-[375px]:pt-16 md:pt-20">
            <AnimatePresence mode="wait">
              {showAboutPage ? (
                <PageTransition key="about">
                  <About />
                </PageTransition>
              ) : showContactPage ? (
                <PageTransition key="contact">
                  <Contact />
                </PageTransition>
              ) : showAddressesPage && !isRestrictedAdmin ? (
                <PageTransition key="addresses">
                  <AddressesPage onBack={handleBackNavigation} />
                </PageTransition>
              ) : showCompanyAddressesPage && !isRestrictedAdmin ? (
                <PageTransition key="company-details">
                  <MyCompanyDetailsPage onBack={handleBackNavigation} />
                </PageTransition>
              ) : showOrdersPage && !isRestrictedAdmin ? (
                <PageTransition key="orders">
                  <OrdersPage
                    onBack={handleBackNavigation}
                    allProducts={products}
                    onOpenDetails={handleOpenProductDetailsPage}
                  />
                </PageTransition>
              ) : showHelpCenterPage ? (
                <PageTransition key="help-center">
                  <HelpCenter />
                </PageTransition>
              ) : showReturnsPage ? (
                <PageTransition key="returns">
                  <Returns />
                </PageTransition>
              ) : showShippingInfoPage ? (
                <PageTransition key="shipping-info">
                  <ShippingInfo />
                </PageTransition>
              ) : showTrackOrderPage ? (
                <PageTransition key="track-order">
                  <TrackOrder />
                </PageTransition>
              ) : showWarrantyPage ? (
                <PageTransition key="warranty">
                  <Warranty />
                </PageTransition>
              ) : showTermsOfServicePage ? (
                <PageTransition key="terms">
                  <TermsOfService onBack={handleBackNavigation} />
                </PageTransition>
              ) : showPrivacyPolicyPage ? (
                <PageTransition key="privacy">
                  <PrivacyPolicy onBack={handleBackNavigation} />
                </PageTransition>
              ) : showNotificationsPage ? (
                <PageTransition key="notifications">
                  <NotificationsPage onBack={() => {
                    setHash('home');
                    scrollToTop();
                  }} />
                </PageTransition>
              ) : showCartPage && !isRestrictedAdmin ? (
                <PageTransition key="cart">
                  <CartPage
                    items={cartItems}
                    onBack={() => setShowCartPage(false)}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                    onLoginClick={() => setLoginState(null)}
                    onCheckout={handleCheckout}
                    onOpenDetails={handleOpenProductDetailsPage}
                    clearCart={handleClearCart}
                    isGuestUser={!currentUser}
                    unselectedIds={cartUnselectedIds}
                    setUnselectedIds={setCartUnselectedIds}
                  />
                </PageTransition>
              ) : showCheckoutPage && !isRestrictedAdmin ? (
                <PageTransition key="checkout">
                  <CheckoutPage
                    items={checkoutItems.length > 0 ? checkoutItems : cartItems}
                    onOrderComplete={handleOrderComplete}
                    onBack={handleBackNavigation}
                  />
                </PageTransition>
              ) : showFavoritesPage && !isRestrictedAdmin ? (
                <PageTransition key="favorites">
                  <FavoritesPage
                    favorites={favorites}
                    onBack={() => {
                      setShowFavoritesPage(false);
                      setHash('home');
                      scrollToTop();
                    }}
                    onAddToCart={handleAddToCart}
                    onAddToWishlist={handleAddToWishlist}
                    onOpenDetails={handleOpenProductDetailsPage}
                    onClearFavorites={handleClearFavorites}
                  />
                </PageTransition>
              ) : showProductDetailsPage && selectedProduct ? (
                <PageTransition key="product-details">
                  <ProductDetailsPage
                    product={selectedProduct}
                    onBack={() => {
                      setShowProductDetailsPage(false);
                      setSelectedProduct(null);
                      handleBackNavigation();
                      scrollToTop();
                    }}
                    onAddToCart={handleAddToCart}
                    onAddToWishlist={handleAddToWishlist}
                    favorites={favorites}
                    cartItems={cartItems}
                    onOpenByProductId={(targetProductId) => {
                      if (!targetProductId) return;
                      const found = products.find((p) => {
                        const displayId = p['product-id'];
                        if (displayId && String(displayId) === String(targetProductId)) return true;

                        const rawId = p.raw?.identifiers?.productId || p.raw?._id || p.raw?.id || p.id || p._id;
                        return String(rawId) === String(targetProductId);
                      });
                      if (found) {
                        handleOpenProductDetailsPage(found);
                      }
                    }}
                    allProducts={products}
                  />
                </PageTransition>
              ) : showCategoryList ? (
                <PageTransition key="category-list">
                  <CategoryListPage
                    category={selectedCategoryForList || 'Search Results'}
                    searchQuery={searchQuery}
                    products={selectedCategoryForList ? filteredCategoryListProducts : filteredProducts}
                    onBack={() => {
                      setShowCategoryList(false);
                      setSelectedCategoryForList('');
                      setHash('home');
                      scrollToTop();
                    }}
                    onAddToCart={handleAddToCart}
                    onAddToWishlist={handleAddToWishlist}
                    onOpenDetails={handleOpenProductDetailsPage}
                    favorites={favorites}
                    initialFilters={initialCategoryFilters}
                  />
                </PageTransition>
              ) : (
                <PageTransition key="home-content">
                  <>
                    {!searchQuery && !selectedCategory && (
                      <Home
                        products={products
                          .slice() // Create a copy
                          .sort((a, b) => {
                            const orderA = a.raw?.marketing?.featuredOrder || 0;
                            const orderB = b.raw?.marketing?.featuredOrder || 0;
                            const bestA = a.raw?.marketing?.isBestseller || false;
                            const bestB = b.raw?.marketing?.isBestseller || false;

                            // 1. Priority: Featured Order (1-5 comes first, 0 is last/none)
                            // Treat 0 as infinity for sorting
                            const effectiveOrderA = orderA === 0 ? 9999 : orderA;
                            const effectiveOrderB = orderB === 0 ? 9999 : orderB;

                            if (effectiveOrderA !== effectiveOrderB) {
                              return effectiveOrderA - effectiveOrderB;
                            }

                            // 2. Priority: Bestseller (True comes before False)
                            if (bestA !== bestB) {
                              return bestA ? -1 : 1;
                            }

                            // 3. Fallback: Tie-breaker (e.g., Discount Percentage)
                            const discA = a['discount-percentage'] || 0;
                            const discB = b['discount-percentage'] || 0;
                            return discB - discA; // Higher discount first
                          })
                          .slice(0, 12)}
                        allProducts={products}
                        onAddToCart={handleAddToCart}
                        onAddToWishlist={handleAddToWishlist}
                        onCategorySelect={handleCategorySelect}
                        onOpenDetails={handleOpenProductDetailsPage}
                        favorites={favorites}
                        categories={subcategories}
                      />

                    )}

                    {(searchQuery || selectedCategory) && (
                      <div className="min-h-screen bg-gray-50 pt-16 md:pt-0">
                        <div className="bg-white shadow-sm border-b sticky top-16 md:top-16 z-10">
                          <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
                            <div className="flex items-center justify-between h-12 sm:h-14 md:h-16">
                              <button
                                onClick={() => {
                                  setSearchQuery('');
                                  setLocalSearchQuery('');
                                  setSelectedCategory('');
                                  setHash('home');
                                  scrollToTop();
                                }}
                                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors text-xs sm:text-sm md:text-base flex-shrink-0"
                              >
                                <svg
                                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                                  />
                                </svg>
                                <span>Back</span>
                              </button>

                              <h1 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 truncate px-2 sm:px-4 max-w-[50vw] sm:max-w-none text-center">
                                {getGridTitle()}
                              </h1>

                              <div className="w-12 sm:w-16 md:w-32 flex-shrink-0" />
                            </div>
                          </div>
                        </div>

                        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8 md:pt-0">
                          <div className="mb-4 text-xs sm:text-sm text-gray-600">
                            {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} found
                          </div>

                          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-4 lg:gap-5 items-stretch">
                            {filteredProducts.length > 0 ? (
                              filteredProducts.map((product, index) => (
                                <div
                                  key={`${product['product-id'] || product['product-title']}-${index}`}
                                  className="cursor-pointer h-full animate-fade-in"
                                  style={{
                                    animationDelay: `${index * 50}ms`,
                                    animationFillMode: 'both',
                                  }}
                                >
                                  <ProductCard
                                    product={product}
                                    onAddToCart={handleAddToCart}
                                    onAddToWishlist={handleAddToWishlist}
                                    isFavorite={favorites.some(
                                      (fav) =>
                                        fav['product-id'] === product['product-id'] ||
                                        fav['product-title'] === product['product-title']
                                    )}
                                    onOpenDetails={handleOpenProductDetailsPage}
                                    className="h-full flex flex-col"
                                  />
                                </div>
                              ))
                            ) : (
                              <div className="col-span-full text-center py-12">
                                <p className="text-gray-500">No products found matching your search.</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                </PageTransition>
              )}
            </AnimatePresence>
          </main>

          <AnimatePresence>
            {isLoginOpen && (
              <motion.div
                key="login-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100]"
              >
                <LoginPage onLoginSuccess={handleLoginSuccess} />
              </motion.div>
            )}
          </AnimatePresence>

          {!isLoginOpen && (
            <Footer
              onHomeClick={() => {
                setSearchQuery('');
                setSelectedCategory('');
                setHash('home');
                scrollToTop();
              }}
              onCategoriesClick={() => {
                setHash('home');
                setTimeout(() => {
                  const el = document.getElementById('categories');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 0);
              }}
              onFeaturedClick={() => {
                setHash('home');
                setTimeout(() => {
                  const el = document.getElementById('products');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 0);
              }}
              onAboutClick={() => { setShowAboutPage(true); setHash('about'); scrollToTop(); }}
              onContactClick={() => { setShowContactPage(true); setHash('contact'); scrollToTop(); }}
              onHelpClick={() => { setHash('help'); scrollToTop(); }}
              onReturnsClick={() => { setHash('returns'); scrollToTop(); }}
              onShippingClick={() => { setHash('shipping'); scrollToTop(); }}
              onTrackOrderClick={() => { setHash('track-order'); scrollToTop(); }}
              onWarrantyClick={() => { setHash('warranty'); scrollToTop(); }}
              onPrivacyPolicyClick={() => { setHash('privacy'); scrollToTop(); }}
              onTermsOfServiceClick={() => { setHash('terms'); scrollToTop(); }}
            />
          )}
        </>
      )}
    </div>
  );
}

export default Root;