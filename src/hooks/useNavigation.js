import { useState, useEffect } from 'react';
import { getAvailableAdminPages, ROLE_PERMISSIONS } from '../utils/permissions';

export const useNavigation = (products, currentUser, showToast) => {
  const [showCartPage, setShowCartPage] = useState(false);
  const [showCheckoutPage, setShowCheckoutPage] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [showFavoritesPage, setShowFavoritesPage] = useState(false);
  const [showCategoryList, setShowCategoryList] = useState(false);
  const [selectedCategoryForList, setSelectedCategoryForList] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showProductDetailsPage, setShowProductDetailsPage] = useState(false);
  const [showAboutPage, setShowAboutPage] = useState(false);
  const [showContactPage, setShowContactPage] = useState(false);
  const [showAddressesPage, setShowAddressesPage] = useState(false);
  const [showCompanyAddressesPage, setShowCompanyAddressesPage] = useState(false);


  const [showHelpCenterPage, setShowHelpCenterPage] = useState(false);
  const [showReturnsPage, setShowReturnsPage] = useState(false);
  const [showShippingInfoPage, setShowShippingInfoPage] = useState(false);
  const [showTrackOrderPage, setShowTrackOrderPage] = useState(false);
  const [showWarrantyPage, setShowWarrantyPage] = useState(false);
  const [showTermsOfServicePage, setShowTermsOfServicePage] = useState(false);
  const [showPrivacyPolicyPage, setShowPrivacyPolicyPage] = useState(false);
  const [showNotificationsPage, setShowNotificationsPage] = useState(false);
  const [showOrdersPage, setShowOrdersPage] = useState(false);
  const [previousPage, setPreviousPage] = useState('home');
  const [initialCategoryFilters, setInitialCategoryFilters] = useState({
    brand: [],
    subcategory: [],
    subSubcategory: [],
    productType: []
  });
  const [postLoginTarget, setPostLoginTarget] = useState(null);

  // Admin panel state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminCurrentPage, setAdminCurrentPage] = useState('dashboard');

  const slugify = (text) => {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  };

  const setHash = (hash) => {
    if (window && window.location) {
      const newHash = hash.startsWith('#') ? hash : `#${hash}`;
      if (window.location.hash !== newHash) {
        window.location.hash = newHash;
      } else {
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    }
  };

  const handleBackNavigation = () => {
    window.history.back();
  };

  const getOnlyClickedCategoryFilters = (type, value) => {
    const filters = { brand: [], subcategory: [], subSubcategory: [], productType: [], category: [] };
    if (type === 'category') filters.category = [value];
    else if (type === 'subcategory') filters.subcategory = [value];
    else if (type === 'sub-subcategory') filters.subSubcategory = [value];
    return filters;
  };

  const navigateFromHash = (isAdminUser, shouldScroll = true) => {
    const raw = (window.location.hash || '').replace(/^#/, '');

    // Parse query parameters if any
    const [pathPart, queryPart] = raw.split('?');
    const queryParams = {};
    if (queryPart) {
      queryPart.split('&').forEach(param => {
        const [key, value] = param.split('=');
        queryParams[key] = decodeURIComponent(value || '');
      });
    }

    const [route, ...rest] = pathPart.split('/');

    // Reset base UI state
    setShowCartPage(false);
    setShowCheckoutPage(false);
    setIsLoginOpen(false);
    setShowFavoritesPage(false);
    setShowCategoryList(false);
    setSelectedCategoryForList('');
    setShowProductDetailsPage(false);
    setSelectedProduct(null);
    setShowAboutPage(false);
    setShowContactPage(false);
    setShowAddressesPage(false);
    setShowCompanyAddressesPage(false);
    setShowHelpCenterPage(false);
    setShowReturnsPage(false);
    setShowShippingInfoPage(false);
    setShowTrackOrderPage(false);
    setShowWarrantyPage(false);
    setShowTermsOfServicePage(false);
    setShowPrivacyPolicyPage(false);
    setShowOrdersPage(false);
    setShowNotificationsPage(false);
    setShowAdminPanel(false);

    // Redirect old vendor routes to admin
    if (route === 'vendor') {
      if (!currentUser) {
        setPostLoginTarget('admin');
        setIsLoginOpen(true);
        setHash('login');
        scrollToTop();
      } else {
        setHash('admin');
      }
      return;
    }

    // Admin routes
    if (route === 'admin') {
      if (!currentUser) {
        setPostLoginTarget('admin');
        setIsLoginOpen(true);
        setHash('login');
        scrollToTop();
        return;
      }

      if (currentUser.role === 'customer') {
        setHash('home');
        scrollToTop();
        return;
      }

      setShowAdminPanel(true);
      const subRoute = rest[0] || 'dashboard';

      const availablePages = getAvailableAdminPages(currentUser);
      const canAccessDashboard = currentUser.permissions?.canViewDashboard === true ||
        ROLE_PERMISSIONS[currentUser.role]?.canViewDashboard === true;

      if (subRoute === 'dashboard' && !canAccessDashboard) {
        if (availablePages.length > 0) {
          const firstAvailablePage = availablePages[0].id;
          setAdminCurrentPage(firstAvailablePage);
          setHash(`admin/${firstAvailablePage}`);
          showToast(`Redirected to ${availablePages[0].label} - Dashboard access is restricted to managers.`, 'info');
        } else {
          setHash('home');
          showToast('You do not have access to any admin pages.', 'warning');
        }
        scrollToTop();
        return;
      }

      const hasAccess = subRoute === 'notifications' || availablePages.some(p => p.id === subRoute) ||
        (subRoute === 'dashboard' && canAccessDashboard);

      if (hasAccess) {
        setAdminCurrentPage(subRoute);
      } else {
        if (canAccessDashboard) {
          setAdminCurrentPage('dashboard');
          showToast('Redirected to dashboard - you don\'t have access to that page.', 'info');
        } else if (availablePages.length > 0) {
          const firstAvailablePage = availablePages[0].id;
          setAdminCurrentPage(firstAvailablePage);
          setHash(`admin/${firstAvailablePage}`);
          showToast(`Redirected to ${availablePages[0].label} - you don\'t have access to that page.`, 'info');
        } else {
          setHash('home');
          showToast('You do not have access to any admin pages.', 'warning');
        }
      }

      scrollToTop();
      return;
    }

    // Regular routes
    switch (route) {
      case 'cart':
        setShowCartPage(true);
        break;
      case 'checkout':
        setShowCheckoutPage(true);
        break;
      case 'login':
        setIsLoginOpen(true);
        break;
      case 'favorites':
        setShowFavoritesPage(true);
        break;
      case 'about':
        setShowAboutPage(true);
        break;
      case 'contact':
        setShowContactPage(true);
        break;
      case 'addresses':
        setShowAddressesPage(true);
        break;
      case 'company-details':
        setShowCompanyAddressesPage(true);
        break;
      case 'help':
        setShowHelpCenterPage(true);
        break;
      case 'returns':
        setShowReturnsPage(true);
        break;
      case 'shipping':
        setShowShippingInfoPage(true);
        break;
      case 'track-order':
        setShowTrackOrderPage(true);
        break;
      case 'warranty':
        setShowWarrantyPage(true);
        break;
      case 'terms':
        setShowTermsOfServicePage(true);
        break;
      case 'privacy':
        setShowPrivacyPolicyPage(true);
        break;
      case 'orders':
        setShowOrdersPage(true);
        break;
      case 'notifications':
        setShowNotificationsPage(true);
        break;
      case 'category': {
        const categoryParam = rest[0] || '';
        let categoryName = decodeURIComponent(categoryParam.replace(/-/g, ' '));

        // Find canonical name from products to ensure case-sensitive string matching in filters
        if (products && products.length > 0 && categoryName) {
          const found = products.find(p => {
            const c = p.category || p.raw?.anchor?.category || '';
            return slugify(c) === slugify(categoryName);
          });
          if (found) {
            categoryName = found.category || found.raw?.anchor?.category || categoryName;
          }
        }

        if (categoryName) {
          setSelectedCategoryForList(categoryName);
          if (rest[1] === 'filter' && rest.length >= 4) {
            const type = rest[2];
            const valueParam = rest[3];
            const value = decodeURIComponent(valueParam || '').replace(/-/g, ' ');
            let filters = { brand: [], subcategory: [], subSubcategory: [], productType: [], category: [] };

            if (type === 'subcategory' || type === 'sub-subcategory') {
              filters = getOnlyClickedCategoryFilters(type === 'subcategory' ? 'subcategory' : 'sub-subcategory', value);
            } else {
              // For other filters like brand/product-type, we add them but DO NOT add the main category as a filter
              // because it is already handled by the selectedCategoryForList context
              if (type === 'brand') filters.brand = [value];
              if (type === 'product-type') filters.productType = [value];
            }
            setInitialCategoryFilters(filters);
          } else {
            // No specific filter, just the main category. Reset filters to empty.
            setInitialCategoryFilters({ brand: [], subcategory: [], subSubcategory: [], productType: [], category: [] });
          }
          setShowCategoryList(true);
        }
        break;
      }
      case 'subcategory': {
        const subcategoryParam = rest[0] || '';
        let subcategoryName = decodeURIComponent(subcategoryParam.replace(/-/g, ' '));
        let parentCategory = '';
        let actualSubcategoryName = subcategoryName;

        // Find canonical name from products
        if (products && products.length > 0 && subcategoryName) {
          const found = products.find(p => {
            const sc = p.raw?.anchor?.subcategory || '';
            return slugify(sc) === slugify(subcategoryName);
          });
          if (found) {
            actualSubcategoryName = found.raw?.anchor?.subcategory || subcategoryName;
            parentCategory = found.raw?.anchor?.category || found.category;
          }
        }

        // Helper to parse multiple filters from URL segments
        const parseFilters = (segments, baseFilters) => {
          const filters = { ...baseFilters };
          if (!filters.brand) filters.brand = [];
          if (!filters.productType) filters.productType = [];
          if (!filters.color) filters.color = []; // Add color support
          if (!filters.material) filters.material = []; // Add material support
          if (!filters.subSubcategory) filters.subSubcategory = []; // Add sub-subcategory support

          // Look for 'filter/TYPE/VALUE' blocks
          for (let i = 0; i < segments.length; i++) {
            if (segments[i] === 'filter' && i + 2 < segments.length) {
              const type = segments[i + 1];
              const val = decodeURIComponent(segments[i + 2] || '').replace(/-/g, ' ');
              if (type === 'brand') filters.brand.push(val);
              if (type === 'product-type') filters.productType.push(val);
              if (type === 'color') filters.color.push(val);
              if (type === 'material') filters.material.push(val);
              if (type === 'sub-subcategory') filters.subSubcategory.push(val);
              i += 2; // Skip processed
            }
          }
          return filters;
        };

        if (parentCategory) {
          // Found parent category - use it as context and filter by subcategory
          setSelectedCategoryForList(parentCategory);

          let filters = getOnlyClickedCategoryFilters('subcategory', actualSubcategoryName);
          // Parse additional filters starting from rest[1]
          filters = parseFilters(rest.slice(1), filters);

          setInitialCategoryFilters(filters);
          setShowCategoryList(true);
        } else if (subcategoryName) {
          // Fallback if no parent found
          setSelectedCategoryForList(subcategoryName);

          let filters = { brand: [], subcategory: [], subSubcategory: [], productType: [], category: [] };
          filters = parseFilters(rest.slice(1), filters);

          setInitialCategoryFilters(filters);
          setShowCategoryList(true);
        }
        break;
      }
      case 'sub-subcategory': {
        const subSubcategoryParam = rest[0] || '';
        const subSubcategoryName = decodeURIComponent(subSubcategoryParam.replace(/-/g, ' '));
        if (subSubcategoryName) {
          // Attempt to find the parent subcategory for this sub-subcategory
          let parentSubcategory = '';
          let actualSubSubcategoryName = subSubcategoryName;

          if (products && products.length > 0) {
            const found = products.find(p => {
              const a = p.raw?.anchor || {};
              return (a.subSubcategory || '').toLowerCase() === subSubcategoryName.toLowerCase();
            });
            if (found) {
              parentSubcategory = found.raw?.anchor?.subcategory;
              // Use the actual casing from the product data to ensures the filter matches exactly
              if (found.raw?.anchor?.subSubcategory) {
                actualSubSubcategoryName = found.raw.anchor.subSubcategory;
              }
            }
          }

          if (parentSubcategory) {
            // If parent found, use it as the main category context
            setSelectedCategoryForList(parentSubcategory);
            // And apply the sub-subcategory as a filter using correct casing
            const filters = getOnlyClickedCategoryFilters('sub-subcategory', actualSubSubcategoryName);
            setInitialCategoryFilters(filters);
            setShowCategoryList(true);
          } else {
            // Fallback: use sub-subcategory name if parent not found
            setSelectedCategoryForList(subSubcategoryName);
            const filters = getOnlyClickedCategoryFilters('sub-subcategory', subSubcategoryName);
            setInitialCategoryFilters(filters);
            setShowCategoryList(true);
          }
        }
        break;
      }
      case 'product': {
        const categoryParam = rest[0] || '';
        const productId = rest[1] || '';
        const productSlug = rest[2] || '';

        // Handle short URL: #product/ID (Legacy) -> Canonicalize to full URL
        if (rest.length === 1 && categoryParam) {
          const id = categoryParam;
          if (products.length) {
            const found = products.find(p =>
              (p.raw?.identifiers?.productId && String(p.raw.identifiers.productId) === id) ||
              (p.id && String(p.id) === id) ||
              (p.raw?.identifiers?.sku && String(p.raw.identifiers.sku) === id)
            );
            if (found) {
              const correctSlug = found.raw?.identifiers?.slug || slugify(found['product-title']);
              const correctCategory = slugify(found.category || found.raw?.anchor?.category || 'general');
              const correctId = found.raw?.identifiers?.productId || found.id || id;

              // Redirect to full canonical URL
              const newHash = `product/${correctCategory}/${correctId}/${correctSlug}`;
              if (window.location.hash !== `#${newHash}`) {
                window.location.replace(`#${newHash}`);
                return;
              }

              setSelectedProduct(found);
              setShowProductDetailsPage(true);
              break;
            }
          }
        }

        // Full URL handler: #product/category/id/slug
        if (products.length && productId) {
          // 1. Find product by ID first (Priority)
          const found = products.find(p =>
            (p['product-id'] && String(p['product-id']) === productId) ||
            (p.raw?.identifiers?.productId && String(p.raw.identifiers.productId) === productId) ||
            (p.raw?._id && String(p.raw._id) === productId) ||
            (p.raw?.id && String(p.raw?.id) === productId) ||
            (p.id && String(p.id) === productId) ||
            (p._id && String(p._id) === productId)
          );

          if (found) {
            // 2. Calculate correct URL components
            const correctSlug = found.raw?.identifiers?.slug || slugify(found['product-title']);
            const correctCategory = slugify(found.category || found.raw?.anchor?.category || 'general');
            // Use the ID from the product if available to ensure canonical casing, else use input
            const correctId = found.raw?.identifiers?.productId || found.id || productId;

            // 3. Check for mismatch and Auto-Correct
            if (correctSlug !== productSlug || correctCategory !== categoryParam) {
              const newHash = `product/${correctCategory}/${correctId}/${correctSlug}`;
              // Redirect to correct URL
              window.location.replace(`#${newHash}`);
              return;
            }

            // 4. Render if URL is correct
            setSelectedProduct(found);
            setShowProductDetailsPage(true);
          } else {
            // Product not found by ID.
            // You could fallback to slug search here if desired, otherwise do nothing (or show 404 ideally)
            // For now, let's try to match by slug just in case the ID was wrong but slug was right?
            // But user requirement specifically asked for ID mapping.
            // If we don't find it, we don't show details page (resets to home/empty state handled by cleanup)
          }
        }
        break;
      }
      // Add more route handlers as needed
      case 'home':
      default:
        setInitialCategoryFilters({ brand: [], subcategory: [], subSubcategory: [], productType: [], category: [] });
        break;
    }
    if (shouldScroll) scrollToTop();
  };

  useEffect(() => {
    const isAdminUser = (user) => {
      if (!user || !user.role) return false;
      return ['staff', 'admin', 'manager', 'superadmin', 'vendor'].includes(user.role);
    };

    navigateFromHash(isAdminUser, false);
    const handler = () => navigateFromHash(isAdminUser, true);
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, [products, currentUser]);

  return {
    // State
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
    showCompanyAddressesPage,
    showHelpCenterPage,
    showReturnsPage,
    showShippingInfoPage,
    showTrackOrderPage,
    showWarrantyPage,
    showTermsOfServicePage,
    showPrivacyPolicyPage,
    showNotificationsPage,
    showOrdersPage,
    previousPage,
    initialCategoryFilters,
    postLoginTarget,
    showAdminPanel,
    adminCurrentPage,


    // Setters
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
    setShowCompanyAddressesPage,
    setShowHelpCenterPage,
    setShowReturnsPage,
    setShowShippingInfoPage,
    setShowTrackOrderPage,
    setShowWarrantyPage,
    setShowTermsOfServicePage,
    setShowPrivacyPolicyPage,
    setShowOrdersPage,
    setPreviousPage,
    setInitialCategoryFilters,
    setPostLoginTarget,
    setShowAdminPanel,
    setAdminCurrentPage,


    // Functions
    slugify,
    scrollToTop,
    setHash,
    handleBackNavigation
  };
};