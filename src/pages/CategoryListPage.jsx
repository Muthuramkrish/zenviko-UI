import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Grid, List, Filter, X, Check, ShoppingCart, ChevronDown, EyeOff, ArrowUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { fuzzySearchProducts } from '../utils/fuzzySearch';

import { useReducedMotion, getAnimationClasses } from '../hooks/useReducedMotion';
import ProductCard from '../components/ProductCard';

const CategoryListPage = ({
  category,
  products,
  onAddToCart,
  onAddToWishlist,
  onOpenDetails,
  favorites = [],
  initialFilters,
  searchQuery // Global search query from parent
}) => {
  const [viewMode, setViewMode] = React.useState('grid');
  const [sortBy, setSortBy] = React.useState('name');
  const [sortedProducts, setSortedProducts] = React.useState(products);
  const [showFilters, setShowFilters] = React.useState(false);
  const [isDesktop, setIsDesktop] = React.useState(typeof window !== 'undefined' ? window.innerWidth >= 1024 : false);
  const subcategorySectionRef = React.useRef(null);
  const { currentUser } = useAuth();
  const isAdmin = ['staff', 'admin', 'manager', 'superadmin'].includes(currentUser?.role);

  // Products search query within Category Page
  // Products search query within Category Page
  const [productSearchQuery, setProductSearchQuery] = React.useState('');

  // Scroll to Top Logic
  const [showScrollTop, setShowScrollTop] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      const isScrolledDown = window.scrollY > 300;
      // Check if we're near the bottom to avoid overlapping footer
      const isNearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100;
      setShowScrollTop(isScrolledDown && !isNearBottom);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Sync global search query to local state
  React.useEffect(() => {
    if (typeof searchQuery !== 'undefined') {
      setProductSearchQuery(searchQuery || '');
    }
  }, [searchQuery]);



  // Reduced motion support
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  //

  // Derived prices
  const allPrices = React.useMemo(() => products.map(p => parseInt(p['new-price']) || 0).filter(n => !isNaN(n)), [products]);
  const minPrice = React.useMemo(() => (allPrices.length ? Math.min(...allPrices) : 0), [allPrices]);
  const maxPrice = React.useMemo(() => (allPrices.length ? Math.max(...allPrices) : 0), [allPrices]);

  // Filter states - keeping only relevant filters for electrical products
  const [priceRange, setPriceRange] = React.useState([minPrice, maxPrice]);
  const [selectedBrands, setSelectedBrands] = React.useState(initialFilters?.brand || []);
  const [selectedProductTypes, setSelectedProductTypes] = React.useState(initialFilters?.productType || []);
  const [selectedCategories, setSelectedCategories] = React.useState(initialFilters?.category || []);
  const [selectedSubcategories, setSelectedSubcategories] = React.useState(initialFilters?.subcategory || []);
  const [selectedSubSubcategories, setSelectedSubSubcategories] = React.useState(initialFilters?.subSubcategory || []);
  const [selectedPowerRanges, setSelectedPowerRanges] = React.useState([]);
  const [selectedColors, setSelectedColors] = React.useState([]);
  const [selectedSizes, setSelectedSizes] = React.useState([]);
  const [selectedMaterials, setSelectedMaterials] = React.useState([]);
  const [selectedCertifications, setSelectedCertifications] = React.useState([]);
  const [selectedWarranties, setSelectedWarranties] = React.useState([]);
  const [showOnlyDiscounted, setShowOnlyDiscounted] = React.useState(false);
  const [selectedDiscountBucket, setSelectedDiscountBucket] = React.useState(0);
  const [showOnlyInStock, setShowOnlyInStock] = React.useState(false);
  const [filteredProducts, setFilteredProducts] = React.useState(products);
  const [isFiltering, setIsFiltering] = useState(false);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  // Wrapper for Add to Cart to show global loader
  const handleAddToCart = async (product) => {
    setIsGlobalLoading(true);
    try {
      await onAddToCart(product);
    } finally {
      setIsGlobalLoading(false);
    }
  };
  // Suppress one-time cleanup after route-driven filter updates to avoid
  // removing freshly applied sub-subcategory before products re-filter
  const suppressCleanupRef = React.useRef(false);

  // Sync selected filters when route-provided initialFilters or category changes
  React.useEffect(() => {
    if (initialFilters) {
      setSelectedBrands(initialFilters.brand || []);
      setSelectedProductTypes(initialFilters.productType || []);
      setSelectedCategories(initialFilters.category || []);
      setSelectedSubcategories(initialFilters.subcategory || []);
      setSelectedSubSubcategories(initialFilters.subSubcategory || []);
      // On route-provided filter change, reset filteredProducts to full
      // product list and suppress cleanup once so new options remain valid
      setFilteredProducts(products);
      suppressCleanupRef.current = true;
    } else {
      setSelectedBrands([]);
      setSelectedProductTypes([]);
      setSelectedCategories([]);
      setSelectedSubcategories([]);
      setSelectedSubSubcategories([]);
    }
    // Reset pagination on filter context change
    setCurrentPage(1);
  }, [initialFilters, category]);

  // Keep price range in sync when products change
  useEffect(() => {
    setPriceRange([minPrice, maxPrice]);
  }, [minPrice, maxPrice]);

  // Pagination
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 12;
  // Scroll to top whenever page changes (covers both top and bottom pagination controls)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [currentPage]);

  // Brand search UI state
  const [brandQuery, setBrandQuery] = React.useState('');


  // Centralized filtering logic
  const getFilteredProducts = React.useCallback((sourceProducts, filters, excludeKey = null) => {
    let result = [...sourceProducts];

    // Local Product Search Filter
    if (filters.productSearchQuery && filters.productSearchQuery.trim()) {
      const query = filters.productSearchQuery.trim();
      result = fuzzySearchProducts(result, query, 0.6);
    }

    // Price range filter
    if (filters.priceRange && filters.priceRange.length === 2 && excludeKey !== 'price') {
      result = result.filter(product => {
        const price = parseInt(product['new-price']);
        return !isNaN(price) && price >= filters.priceRange[0] && price <= filters.priceRange[1];
      });
    }

    // Brand filter
    if (filters.selectedBrands.length > 0 && excludeKey !== 'brand') {
      result = result.filter(product => {
        const brand = product.raw?.anchor?.brand;
        return filters.selectedBrands.includes(brand);
      });
    }

    // Product Type filter
    if (filters.selectedProductTypes.length > 0 && excludeKey !== 'productType') {
      result = result.filter(product => {
        const productType = product.raw?.anchor?.productType;
        return filters.selectedProductTypes.includes(productType);
      });
    }

    // Category filter
    if (filters.selectedCategories.length > 0 && excludeKey !== 'category') {
      result = result.filter(product => {
        const category = product.raw?.anchor?.category;
        return filters.selectedCategories.includes(category);
      });
    }

    // Subcategory filter
    // Note: If we are calculating options for "Subcategory", we exclude the subcategory filter itself
    if (filters.selectedSubcategories.length > 0 && excludeKey !== 'subcategory') {
      result = result.filter(product => {
        const subcategory = product.raw?.anchor?.subcategory;
        // Use loose comparison to handle casing differences
        return subcategory && filters.selectedSubcategories.some(s => s.toLowerCase() === subcategory.toLowerCase());
      });
    }

    // Sub-subcategory filter
    if (filters.selectedSubSubcategories.length > 0 && excludeKey !== 'subSubcategory') {
      result = result.filter(product => {
        const subSubcategory = product.raw?.anchor?.subSubcategory;
        // Use loose comparison to handle casing differences
        return subSubcategory && filters.selectedSubSubcategories.some(s => s.toLowerCase() === subSubcategory.toLowerCase());
      });
    }

    // Power range filter
    if (filters.selectedPowerRanges.length > 0 && excludeKey !== 'powerRange') {
      result = result.filter(product => {
        const specs = product.raw?.characteristics?.specifications || [];
        const powerSpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('power') ||
          spec.name?.toLowerCase().includes('watt') ||
          spec.name?.toLowerCase().includes('wattage')
        );
        if (powerSpec && powerSpec.value) {
          const powerValue = parseInt(powerSpec.value);
          if (!isNaN(powerValue)) {
            let powerRange = '';
            if (powerValue <= 10) powerRange = '0-10W';
            else if (powerValue <= 25) powerRange = '11-25W';
            else if (powerValue <= 50) powerRange = '26-50W';
            else if (powerValue <= 100) powerRange = '51-100W';
            else if (powerValue <= 500) powerRange = '101-500W';
            else powerRange = '500W+';
            return filters.selectedPowerRanges.includes(powerRange);
          }
        }
        return false;
      });
    }

    // Certification filter
    if (filters.selectedCertifications.length > 0 && excludeKey !== 'certification') {
      result = result.filter(product => {
        const specs = product.raw?.characteristics?.specifications || [];
        const certSpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('certification') ||
          spec.name?.toLowerCase().includes('standard') ||
          spec.name?.toLowerCase().includes('compliance')
        );
        return certSpec && certSpec.value && filters.selectedCertifications.includes(certSpec.value);
      });
    }

    // Warranty filter
    if (filters.selectedWarranties.length > 0 && excludeKey !== 'warranty') {
      result = result.filter(product => {
        const specs = product.raw?.characteristics?.specifications || [];
        const warrantySpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('warranty') ||
          spec.name?.toLowerCase().includes('guarantee')
        );
        return warrantySpec && warrantySpec.value && filters.selectedWarranties.includes(warrantySpec.value);
      });
    }

    // Color filter
    if (filters.selectedColors.length > 0 && excludeKey !== 'color') {
      result = result.filter(product => {
        const variants = product.raw?.classification?.variants || [];
        const hasColor = variants.some(variant =>
          variant.attributes?.color && filters.selectedColors.includes(variant.attributes.color)
        );
        if (hasColor) return true;

        const specs = product.raw?.characteristics?.specifications || [];
        const colorSpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('color') ||
          spec.name?.toLowerCase().includes('colour')
        );
        return colorSpec && colorSpec.value && filters.selectedColors.includes(colorSpec.value);
      });
    }

    // Size filter
    if (filters.selectedSizes.length > 0 && excludeKey !== 'size') {
      result = result.filter(product => {
        const variants = product.raw?.classification?.variants || [];
        const hasSize = variants.some(variant =>
          variant.attributes?.size && filters.selectedSizes.includes(variant.attributes.size)
        );
        if (hasSize) return true;

        const specs = product.raw?.characteristics?.specifications || [];
        const sizeSpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('size') ||
          spec.name?.toLowerCase().includes('dimension')
        );
        return sizeSpec && sizeSpec.value && filters.selectedSizes.includes(sizeSpec.value);
      });
    }

    // Material filter
    if (filters.selectedMaterials.length > 0 && excludeKey !== 'material') {
      result = result.filter(product => {
        const specs = product.raw?.characteristics?.specifications || [];
        const materialSpec = specs.find(spec =>
          spec.name?.toLowerCase().includes('material') ||
          spec.name?.toLowerCase().includes('construction')
        );
        return materialSpec && materialSpec.value && filters.selectedMaterials.includes(materialSpec.value);
      });
    }

    // Discount filter
    if (filters.showOnlyDiscounted && excludeKey !== 'discount') {
      result = result.filter(product => {
        const oldPrice = parseInt(product['old-price']);
        const newPrice = parseInt(product['new-price']);
        return !isNaN(oldPrice) && !isNaN(newPrice) && oldPrice > newPrice;
      });
    }

    // Discount bucket filter
    if (filters.selectedDiscountBucket > 0 && excludeKey !== 'discountBucket') {
      result = result.filter(product => {
        const oldPrice = parseInt(product['old-price']);
        const newPrice = parseInt(product['new-price']);
        if (isNaN(oldPrice) || isNaN(newPrice) || oldPrice <= newPrice) return false;

        const discountPercent = ((oldPrice - newPrice) / oldPrice) * 100;
        return discountPercent >= filters.selectedDiscountBucket;
      });
    }

    // Stock filter
    if (filters.showOnlyInStock && excludeKey !== 'stock') {
      result = result.filter(product => {
        const variants = product.raw?.classification?.variants || [];
        return variants.some(variant => (variant.inventory || 0) > 0);
      });
    }

    return result;
  }, []);

  const currentFilters = React.useMemo(() => ({
    priceRange, selectedBrands, selectedProductTypes, selectedCategories,
    selectedSubcategories, selectedSubSubcategories, selectedPowerRanges,
    selectedColors, selectedSizes, selectedMaterials, selectedCertifications,
    selectedWarranties, showOnlyDiscounted, selectedDiscountBucket, showOnlyInStock,
    productSearchQuery
  }), [priceRange, selectedBrands, selectedProductTypes, selectedCategories,
    selectedSubcategories, selectedSubSubcategories, selectedPowerRanges,
    selectedColors, selectedSizes, selectedMaterials, selectedCertifications,
    selectedWarranties, showOnlyDiscounted, selectedDiscountBucket, showOnlyInStock,
    productSearchQuery
  ]);

  // Main filtered products for display (applies ALL filters)
  React.useEffect(() => {
    // Execute filtering immediately to prevent loading flash
    setFilteredProducts(getFilteredProducts(products, currentFilters));
    setCurrentPage(1);
  }, [products, currentFilters, getFilteredProducts]);

  // Derived available options (memoized)
  // Each one calculates options based on 'currentFilters' BUT excluding its own key
  // This prevents the "disappearing options" issue
  const availableBrandsObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'brand'), [products, currentFilters, getFilteredProducts]);
  const availableCategoriesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'category'), [products, currentFilters, getFilteredProducts]);
  const availableSubcategoriesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'subcategory'), [products, currentFilters, getFilteredProducts]);
  const availableSubSubcategoriesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'subSubcategory'), [products, currentFilters, getFilteredProducts]);
  const availablePowerRangesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'powerRange'), [products, currentFilters, getFilteredProducts]);
  const availableColorsObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'color'), [products, currentFilters, getFilteredProducts]);
  const availableSizesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'size'), [products, currentFilters, getFilteredProducts]);
  const availableMaterialsObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'material'), [products, currentFilters, getFilteredProducts]);
  const availableCertificationsObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'certification'), [products, currentFilters, getFilteredProducts]);
  const availableWarrantiesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'warranty'), [products, currentFilters, getFilteredProducts]);
  const availableProductTypesObj = React.useMemo(() => getFilteredProducts(products, currentFilters, 'productType'), [products, currentFilters, getFilteredProducts]);


  const getAvailableOptions = (filteredList, extractor) => {
    const options = filteredList.map(extractor).filter(item => item && typeof item === 'string' && item.trim() !== '');
    return [...new Set(options)].sort();
  };

  const getAvailableSpesOptions = (filteredList, keyword) => {
    const options = [];
    filteredList.forEach(product => {
      const specs = product.raw?.characteristics?.specifications || [];
      const spec = specs.find(s => s.name?.toLowerCase().includes(keyword));
      if (spec && spec.value) options.push(spec.value);
    });
    return [...new Set(options)].sort();
  }

  // Use the specific filtered lists for each option set
  const brands = React.useMemo(() => getAvailableOptions(availableBrandsObj, p => p.raw?.anchor?.brand), [availableBrandsObj]);
  const categories = React.useMemo(() => getAvailableOptions(availableCategoriesObj, p => p.raw?.anchor?.category), [availableCategoriesObj]);
  const subcategories = React.useMemo(() => getAvailableOptions(availableSubcategoriesObj, p => p.raw?.anchor?.subcategory), [availableSubcategoriesObj]);
  const subSubcategories = React.useMemo(() => getAvailableOptions(availableSubSubcategoriesObj, p => p.raw?.anchor?.subSubcategory), [availableSubSubcategoriesObj]);
  const productTypes = React.useMemo(() => getAvailableOptions(availableProductTypesObj, p => p.raw?.anchor?.productType), [availableProductTypesObj]);

  const powerRanges = React.useMemo(() => {
    const ranges = [];
    availablePowerRangesObj.forEach(product => {
      // ... (reuse existing logic for power ranges extraction from availablePowerRangesObj products)
      const specs = product.raw?.characteristics?.specifications || [];
      const powerSpec = specs.find(spec =>
        spec.name?.toLowerCase().includes('power') ||
        spec.name?.toLowerCase().includes('watt') ||
        spec.name?.toLowerCase().includes('wattage')
      );
      if (powerSpec && powerSpec.value) {
        const powerValue = parseInt(powerSpec.value);
        if (!isNaN(powerValue)) {
          if (powerValue <= 10) ranges.push('0-10W');
          else if (powerValue <= 25) ranges.push('11-25W');
          else if (powerValue <= 50) ranges.push('26-50W');
          else if (powerValue <= 100) ranges.push('51-100W');
          else if (powerValue <= 500) ranges.push('101-500W');
          else ranges.push('500W+');
        }
      }
    });
    return [...new Set(ranges)].sort();
  }, [availablePowerRangesObj]);


  const colors = React.useMemo(() => {
    // Reuse logic but on availableColorsObj
    const opts = [];
    availableColorsObj.forEach(product => {
      const variants = product.raw?.classification?.variants || [];
      variants.forEach(v => { if (v.attributes?.color) opts.push(v.attributes.color); });
      const specs = product.raw?.characteristics?.specifications || [];
      const cSpec = specs.find(s => s.name?.toLowerCase().includes('color') || s.name?.toLowerCase().includes('colour'));
      if (cSpec && cSpec.value) opts.push(cSpec.value);
    });
    return [...new Set(opts)].sort();
  }, [availableColorsObj]);

  const sizes = React.useMemo(() => {
    const opts = [];
    availableSizesObj.forEach(product => {
      const variants = product.raw?.classification?.variants || [];
      variants.forEach(v => { if (v.attributes?.size) opts.push(v.attributes.size); });
      const specs = product.raw?.characteristics?.specifications || [];
      const sSpec = specs.find(s => s.name?.toLowerCase().includes('size') || s.name?.toLowerCase().includes('dimension'));
      if (sSpec && sSpec.value) opts.push(sSpec.value);
    });
    return [...new Set(opts)].sort();
  }, [availableSizesObj]);

  const materials = React.useMemo(() => getAvailableSpesOptions(availableMaterialsObj, 'material'), [availableMaterialsObj]);
  const certifications = React.useMemo(() => getAvailableSpesOptions(availableCertificationsObj, 'certification'), [availableCertificationsObj]);
  const warranties = React.useMemo(() => getAvailableSpesOptions(availableWarrantiesObj, 'warranty'), [availableWarrantiesObj]);




  React.useEffect(() => {
    let sorted = [...filteredProducts];
    switch (sortBy) {
      case 'price-low':
        sorted.sort((a, b) => parseInt(a['new-price']) - parseInt(b['new-price']));
        break;
      case 'price-high':
        sorted.sort((a, b) => parseInt(b['new-price']) - parseInt(a['new-price']));
        break;
      case 'name':
        sorted.sort((a, b) => a['product-title'].localeCompare(b['product-title']));
        break;
      default:
        break;
    }
    setSortedProducts(sorted);
  }, [filteredProducts, sortBy]);

  const isInWishlist = (product) => {
    return favorites.some(fav =>
      fav['product-id'] === product['product-id'] ||
      fav['product-title'] === product['product-title']
    );
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const calculateDiscount = (oldPrice, newPrice) => {
    const discount = ((oldPrice - newPrice) / oldPrice) * 100;
    return Math.round(discount);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

  const handleBrandToggle = (brand) => {
    setSelectedBrands(prev =>
      prev.includes(brand)
        ? prev.filter(b => b !== brand)
        : [...prev, brand]
    );
    scrollToTop();
  };

  const handleProductTypeToggle = (productType) => {
    setSelectedProductTypes(prev =>
      prev.includes(productType)
        ? prev.filter(pt => pt !== productType)
        : [...prev, productType]
    );
    scrollToTop();
  };

  const handleCategoryToggle = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(cat => cat !== category)
        : [...prev, category]
    );
    scrollToTop();
  };

  const handleSubcategoryToggle = (subcategory) => {
    // Prevent one-cycle cleanup from pruning parent category chip
    suppressCleanupRef.current = true;
    setSelectedSubcategories(prev =>
      prev.includes(subcategory)
        ? prev.filter(sc => sc !== subcategory)
        : [...prev, subcategory]
    );
    scrollToTop();
  };

  const handleSubSubcategoryToggle = (subSubcategory) => {
    // Prevent one-cycle cleanup from removing related subcategory/category chips
    suppressCleanupRef.current = true;
    setSelectedSubSubcategories(prev => {
      const isSelected = prev.includes(subSubcategory);
      const next = isSelected ? prev.filter(ssc => ssc !== subSubcategory) : [...prev, subSubcategory];
      return next;
    });
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    scrollToTop();
  };

  const handlePowerRangeToggle = (powerRange) => {
    setSelectedPowerRanges(prev =>
      prev.includes(powerRange)
        ? prev.filter(pr => pr !== powerRange)
        : [...prev, powerRange]
    );
    scrollToTop();
  };

  const handleColorToggle = (color) => {
    setSelectedColors(prev =>
      prev.includes(color)
        ? prev.filter(c => c !== color)
        : [...prev, color]
    );
    scrollToTop();
  };

  const handleSizeToggle = (size) => {
    setSelectedSizes(prev =>
      prev.includes(size)
        ? prev.filter(s => s !== size)
        : [...prev, size]
    );
    scrollToTop();
  };

  const handleMaterialToggle = (material) => {
    setSelectedMaterials(prev =>
      prev.includes(material)
        ? prev.filter(m => m !== material)
        : [...prev, material]
    );
    scrollToTop();
  };

  const handleCertificationToggle = (certification) => {
    setSelectedCertifications(prev =>
      prev.includes(certification)
        ? prev.filter(c => c !== certification)
        : [...prev, certification]
    );
    scrollToTop();
  };

  const handleWarrantyToggle = (warranty) => {
    setSelectedWarranties(prev =>
      prev.includes(warranty)
        ? prev.filter(w => w !== warranty)
        : [...prev, warranty]
    );
    scrollToTop();
  };

  const clearAllFilters = () => {
    setPriceRange([minPrice, maxPrice]);
    setSelectedBrands([]);
    setSelectedProductTypes([]);
    setSelectedCategories([]);
    setSelectedSubcategories([]);
    setSelectedSubSubcategories([]);
    setSelectedPowerRanges([]);
    setSelectedColors([]);
    setSelectedSizes([]);
    setSelectedMaterials([]);
    setSelectedCertifications([]);
    setSelectedWarranties([]);
    setShowOnlyDiscounted(false);
    setSelectedDiscountBucket(0);
    setShowOnlyInStock(false);
    scrollToTop();
    // Clear persisted sub-subcategory selection for this subcategory
    try {
      const key = `lastSubSubcategory:${(category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
      localStorage.removeItem(key);
    } catch (e) { }
  };

  // Applied filter chips
  const chips = [];
  if (priceRange && (priceRange[0] > minPrice || priceRange[1] < maxPrice)) {
    const priceLabel = priceRange[0] === minPrice && priceRange[1] < maxPrice
      ? `Under ${formatPrice(priceRange[1])}`
      : `${formatPrice(priceRange[0])} - ${formatPrice(priceRange[1])}`;
    chips.push({
      type: 'price',
      label: priceLabel,
      onRemove: () => setPriceRange([minPrice, maxPrice])
    });
  }
  selectedBrands.forEach(b => chips.push({
    type: 'brand',
    label: b,
    onRemove: () => setSelectedBrands(prev => prev.filter(x => x !== b))
  }));
  selectedProductTypes.forEach(pt => chips.push({
    type: 'productType',
    label: pt,
    onRemove: () => setSelectedProductTypes(prev => prev.filter(x => x !== pt))
  }));
  selectedCategories.forEach(cat => chips.push({
    type: 'category',
    label: cat,
    onRemove: () => setSelectedCategories(prev => prev.filter(x => x !== cat))
  }));
  selectedSubcategories.forEach(sc => chips.push({
    type: 'subcategory',
    label: sc,
    onRemove: () => setSelectedSubcategories(prev => prev.filter(x => x !== sc))
  }));
  selectedSubSubcategories.forEach(ssc => chips.push({
    type: 'subSubcategory',
    label: ssc,
    onRemove: () => {
      // Avoid one-cycle cleanup removing other active taxonomy chips
      suppressCleanupRef.current = true;
      setSelectedSubSubcategories(prev => prev.filter(x => x !== ssc));
    }
  }));

  // When all sub-subcategory chips are removed, clear persisted value
  React.useEffect(() => {
    if (selectedSubSubcategories.length === 0) {
      try {
        const key = `lastSubSubcategory:${(category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
        localStorage.removeItem(key);
      } catch (e) { }
    }
  }, [selectedSubSubcategories, category]);
  selectedPowerRanges.forEach(pr => chips.push({
    type: 'powerRange',
    label: pr,
    onRemove: () => setSelectedPowerRanges(prev => prev.filter(x => x !== pr))
  }));
  selectedCertifications.forEach(c => chips.push({
    type: 'certification',
    label: c,
    onRemove: () => setSelectedCertifications(prev => prev.filter(x => x !== c))
  }));
  selectedWarranties.forEach(w => chips.push({
    type: 'warranty',
    label: w,
    onRemove: () => setSelectedWarranties(prev => prev.filter(x => x !== w))
  }));
  selectedColors.forEach(c => chips.push({
    type: 'color',
    label: c,
    onRemove: () => setSelectedColors(prev => prev.filter(x => x !== c))
  }));
  selectedSizes.forEach(s => chips.push({
    type: 'size',
    label: s,
    onRemove: () => setSelectedSizes(prev => prev.filter(x => x !== s))
  }));
  selectedMaterials.forEach(m => chips.push({
    type: 'material',
    label: m,
    onRemove: () => setSelectedMaterials(prev => prev.filter(x => x !== m))
  }));

  if (showOnlyDiscounted) {
    chips.push({ type: 'discount', label: 'On Sale', onRemove: () => setShowOnlyDiscounted(false) });
  }

  if (selectedDiscountBucket > 0) {
    chips.push({
      type: 'discountBucket',
      label: `${selectedDiscountBucket}% or more`,
      onRemove: () => setSelectedDiscountBucket(0)
    });
  }

  if (showOnlyInStock) {
    chips.push({ type: 'stock', label: 'In Stock', onRemove: () => setShowOnlyInStock(false) });
  }

  const activeFiltersCount = chips.length;

  // Pagination derived
  const totalResults = sortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const currentStart = (currentPage - 1) * pageSize;
  const currentEnd = Math.min(totalResults, currentStart + pageSize);
  const pageProducts = sortedProducts.slice(currentStart, currentEnd);

  // Display name formatter: keep collection name plural and title-case it
  const formatCategoryTitle = (name) => {
    if (!name) return '';
    const trimmed = String(name).trim();
    return trimmed
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] relative selection:bg-primary-100 selection:text-primary-900">
      {/* Global Loading Overlay */}
      {isGlobalLoading && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="bg-white/90 backdrop-blur-md p-8 rounded-2xl shadow-2xl flex flex-col items-center">
            <LoadingSpinner size="lg" color="primary" showText={true} text="Adding to Cart..." />
          </div>
        </div>
      )}
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary-100/30 rounded-full blur-3xl opacity-50 mix-blend-multiply translate-x-1/3 -translate-y-1/3"></div>
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-100/30 rounded-full blur-3xl opacity-50 mix-blend-multiply -translate-x-1/3 translate-y-1/3"></div>
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white shadow-sm border-b"
        >
          <div className="max-w-7xl 2xl:max-w-full mx-auto px-3 min-[375px]:px-4 sm:px-6 lg:px-8 py-4 md:py-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-0">
              <div className="flex items-center space-x-3 md:space-x-4 transition-all duration-700 opacity-100 translate-x-0">
                <button
                  onClick={() => window.history.back()}
                  className="flex items-center text-gray-600 hover:text-gray-900 transition-all duration-300 text-sm md:text-base hover:scale-105 group"
                >
                  <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 mr-2 group-hover:-translate-x-1 transition-transform duration-300" />
                  <span>Back</span>
                </button>
                <div className="h-5 md:h-6 w-px bg-gradient-to-b from-transparent via-gray-300 to-transparent"></div>
                <div className="animate-fade-in-up">
                  <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-gray-900 to-blue-600 bg-clip-text text-transparent">
                    {formatCategoryTitle(category)}
                  </h1>
                  <p className="text-sm md:text-base text-gray-600 mt-0.5 md:mt-1">
                    <span className="font-semibold text-primary-600">{sortedProducts.length}</span> products available
                  </p>
                </div>
              </div>

              {/* View Controls */}
              <div className="flex items-center space-x-3 md:space-x-4 transition-all duration-700 delay-200 opacity-100 translate-x-0">
                {/* Mobile Filter Button */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="lg:hidden flex items-center space-x-2 bg-gradient-to-r from-blue-900 to-primary-800 text-white px-3 py-2 rounded-lg hover:from-blue-800 hover:to-primary-700 transition-all duration-300 text-sm hover:scale-105 hover:shadow-lg group"
                >
                  <Filter className="w-4 h-4 group-hover:rotate-12 transition-transform duration-300" />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="bg-white text-primary-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-bounce">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                <div className="hidden sm:flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="name">Name</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                  </select>
                </div>

                <div className="hidden sm:flex border border-gray-300 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 transition-all duration-300 ${viewMode === 'grid' ? 'bg-gradient-to-r from-blue-900 to-primary-800 text-white shadow-inner' : 'bg-white text-gray-600 hover:bg-primary-50 hover:text-primary-600'}`}
                  >
                    <Grid className="w-4 h-4 hover:scale-110 transition-transform duration-200" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 transition-all duration-300 ${viewMode === 'list' ? 'bg-gradient-to-r from-blue-900 to-primary-800 text-white shadow-inner' : 'bg-white text-gray-600 hover:bg-primary-50 hover:text-primary-600'}`}
                  >
                    <List className="w-4 h-4 hover:scale-110 transition-transform duration-200" />
                  </button>
                </div>
              </div>
            </div>

            {/* Applied Filter Chips */}
            {chips.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 transition-all duration-700 delay-300 opacity-100 translate-y-0">
                {chips.map((chip, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center bg-gradient-to-r from-blue-50 to-primary-100 text-primary-900 px-3 py-1 rounded-full text-sm border border-primary-200 shadow-sm hover:shadow-md transition-all duration-300 animate-fade-in-up"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    {chip.label}
                    <button onClick={chip.onRemove} className="ml-2 hover:text-primary-700 hover:scale-110 transition-all duration-200 group" aria-label={`Remove ${chip.type}`}>
                      <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
                    </button>
                  </span>
                ))}
                <button onClick={clearAllFilters} className="text-sm text-gray-600 hover:text-primary-600 underline ml-1 hover:scale-105 transition-all duration-200 font-medium">Clear all</button>
              </div>
            )}

          </div>
        </motion.div>

        {/* Main Content */}
        <div className="max-w-7xl 2xl:max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="flex gap-6 md:gap-8">
            {/* Mobile Filter Overlay */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  className="lg:hidden fixed inset-x-0 bottom-0 top-14 min-[375px]:top-12 md:top-14 z-[60] bg-white flex flex-col"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-white shadow-sm z-10">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Filters</h2>
                      <p className="text-sm text-gray-500 mt-0.5">{sortedProducts.length} items found</p>
                    </div>
                    <button
                      onClick={() => setShowFilters(false)}
                      className="p-2 -mr-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  {/* Content */}
                  <div className="flex-1 overflow-y-auto px-5 py-2 custom-scrollbary bg-gray-50/50">
                    <FilterPanel
                      priceRange={priceRange}
                      setPriceRange={setPriceRange}
                      minPrice={minPrice}
                      maxPrice={maxPrice}
                      selectedBrands={selectedBrands}
                      handleBrandToggle={handleBrandToggle}
                      brandQuery={brandQuery}
                      setBrandQuery={setBrandQuery}
                      selectedProductTypes={selectedProductTypes}
                      handleProductTypeToggle={handleProductTypeToggle}
                      selectedCategories={selectedCategories}
                      handleCategoryToggle={handleCategoryToggle}
                      selectedSubcategories={selectedSubcategories}
                      handleSubcategoryToggle={handleSubcategoryToggle}
                      selectedSubSubcategories={selectedSubSubcategories}
                      handleSubSubcategoryToggle={handleSubSubcategoryToggle}
                      selectedPowerRanges={selectedPowerRanges}
                      handlePowerRangeToggle={handlePowerRangeToggle}
                      selectedColors={selectedColors}
                      handleColorToggle={handleColorToggle}
                      selectedSizes={selectedSizes}
                      handleSizeToggle={handleSizeToggle}
                      selectedMaterials={selectedMaterials}
                      handleMaterialToggle={handleMaterialToggle}
                      selectedCertifications={selectedCertifications}
                      handleCertificationToggle={handleCertificationToggle}
                      selectedWarranties={selectedWarranties}
                      handleWarrantyToggle={handleWarrantyToggle}
                      showOnlyDiscounted={showOnlyDiscounted}
                      setShowOnlyDiscounted={setShowOnlyDiscounted}
                      selectedDiscountBucket={selectedDiscountBucket}
                      setSelectedDiscountBucket={setSelectedDiscountBucket}
                      showOnlyInStock={showOnlyInStock}
                      setShowOnlyInStock={setShowOnlyInStock}
                      brands={brands}
                      productTypes={productTypes}
                      categories={categories}
                      subcategories={subcategories}
                      subSubcategories={subSubcategories}
                      powerRanges={powerRanges}
                      colors={colors}
                      sizes={sizes}
                      materials={materials}
                      certifications={certifications}
                      warranties={warranties}
                      clearAllFilters={clearAllFilters}
                      activeFiltersCount={activeFiltersCount}
                      subcategorySectionRef={subcategorySectionRef}
                      isMobile={true}
                      productSearchQuery={productSearchQuery}
                      setProductSearchQuery={setProductSearchQuery}
                      categoryLabel={category}
                    />
                  </div>

                  {/* Footer */}
                  <div className="border-t border-gray-100 p-4 bg-white z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <div className="flex gap-4">
                      <button
                        onClick={clearAllFilters}
                        className="flex-1 py-3.5 border border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition-colors text-sm"
                      >
                        Clear All
                      </button>
                      <button
                        onClick={() => setShowFilters(false)}
                        className="flex-1 py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl font-semibold shadow-lg shadow-primary-200 hover:shadow-primary-300 active:scale-[0.98] transition-all text-sm"
                      >
                        View {sortedProducts.length} Items
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Desktop Filter Sidebar (render only on desktop to avoid duplicate on mobile) */}
            {isDesktop && (
              <div className="hidden lg:block w-80 flex-shrink-0">
                <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-6 sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
                  <FilterPanel
                    priceRange={priceRange}
                    setPriceRange={setPriceRange}
                    minPrice={minPrice}
                    maxPrice={maxPrice}
                    selectedBrands={selectedBrands}
                    handleBrandToggle={handleBrandToggle}
                    brandQuery={brandQuery}
                    setBrandQuery={setBrandQuery}
                    selectedProductTypes={selectedProductTypes}
                    handleProductTypeToggle={handleProductTypeToggle}
                    selectedCategories={selectedCategories}
                    handleCategoryToggle={handleCategoryToggle}
                    selectedSubcategories={selectedSubcategories}
                    handleSubcategoryToggle={handleSubcategoryToggle}
                    selectedSubSubcategories={selectedSubSubcategories}
                    handleSubSubcategoryToggle={handleSubSubcategoryToggle}
                    selectedPowerRanges={selectedPowerRanges}
                    handlePowerRangeToggle={handlePowerRangeToggle}
                    selectedColors={selectedColors}
                    handleColorToggle={handleColorToggle}
                    selectedSizes={selectedSizes}
                    handleSizeToggle={handleSizeToggle}
                    selectedMaterials={selectedMaterials}
                    handleMaterialToggle={handleMaterialToggle}
                    selectedCertifications={selectedCertifications}
                    handleCertificationToggle={handleCertificationToggle}
                    selectedWarranties={selectedWarranties}
                    handleWarrantyToggle={handleWarrantyToggle}
                    showOnlyDiscounted={showOnlyDiscounted}
                    setShowOnlyDiscounted={setShowOnlyDiscounted}
                    selectedDiscountBucket={selectedDiscountBucket}
                    setSelectedDiscountBucket={setSelectedDiscountBucket}
                    showOnlyInStock={showOnlyInStock}
                    setShowOnlyInStock={setShowOnlyInStock}
                    brands={brands}
                    productTypes={productTypes}
                    categories={categories}
                    subcategories={subcategories}
                    subSubcategories={subSubcategories}
                    powerRanges={powerRanges}
                    colors={colors}
                    sizes={sizes}
                    materials={materials}
                    certifications={certifications}
                    warranties={warranties}
                    clearAllFilters={clearAllFilters}
                    activeFiltersCount={activeFiltersCount}
                    subcategorySectionRef={subcategorySectionRef}
                    productSearchQuery={productSearchQuery}
                    setProductSearchQuery={setProductSearchQuery}
                    categoryLabel={category}
                  />
                </div>
              </div>
            )}

            {/* Products Section */}
            <div

              className="flex-1"
            >
              {totalResults === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300 mx-2 min-[320px]:mx-4">
                  <div className="w-24 h-24 mx-auto mb-6 bg-gray-50 rounded-full flex items-center justify-center relative">
                    <div className="absolute inset-0 bg-primary-100 rounded-full animate-ping opacity-20"></div>
                    <Filter className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No products found</h3>
                  <p className="text-gray-500 mb-8 max-w-md mx-auto">We couldn't find any products matching your filters. Try adjusting your search or filter criteria.</p>
                  <button
                    onClick={clearAllFilters}
                    className="bg-primary-600 text-white px-8 py-3 rounded-full hover:bg-primary-700 transition-all shadow-lg hover:shadow-primary-500/30 font-semibold transform hover:-translate-y-0.5 active:scale-95"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Result meta and pagination top */}
                  <div className="flex items-center justify-between mb-4 text-sm text-gray-600">
                    <div>
                      Showing <span className="font-medium text-gray-900">{currentStart + 1}</span> to <span className="font-medium text-gray-900">{currentEnd}</span> of <span className="font-medium text-gray-900">{totalResults}</span> results
                    </div>
                    <Pagination currentPage={currentPage} totalPages={totalPages} onChange={setCurrentPage} />
                  </div>

                  {isFiltering ? (
                    <div className="flex justify-center items-center py-12">
                      <LoadingSpinner size="lg" color="primary" showText={true} text="Filtering products..." />
                    </div>
                  ) : (
                    <motion.div
                      className={
                        viewMode === "grid"
                          ? "grid grid-cols-1 mob-l:grid-cols-2 lg:grid-cols-3 gap-3 xs:gap-4 sm:gap-5 md:gap-6 items-stretch"
                          : "space-y-4"
                      }
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ staggerChildren: 0.1 }}
                      key={currentPage} // Remount on page change to re-trigger animations
                    >
                      {pageProducts.map((product, index) => {
                        const status = product.raw?.status || product.status || 'active';
                        const isInactive = status !== 'active';

                        const statusConfig = {
                          draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
                          inactive: "bg-orange-100 text-orange-800 border-orange-200",
                          discontinued: "bg-red-100 text-red-800 border-red-200"
                        };
                        const currStatusConfig = statusConfig[status] || statusConfig.inactive;

                        // Helper implementation of isInWishlist if not found in scope
                        const isFavorite = favorites.some(fav =>
                          (fav['product-id'] && fav['product-id'] === product['product-id']) ||
                          (fav._id && fav._id === product._id) ||
                          (fav.id && fav.id === product.id)
                        );

                        if (viewMode === 'grid') {
                          return (
                            <motion.div
                              key={product['product-id'] || product['product-title'] || index}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.4 }}
                            >
                              <ProductCard
                                product={{
                                  ...product,
                                  category: product.category || category
                                }}
                                onAddToCart={handleAddToCart}
                                onAddToWishlist={onAddToWishlist}
                                isFavorite={isInWishlist(product)}
                                onOpenDetails={onOpenDetails}
                              />
                            </motion.div>
                          );
                        }

                        return (
                          <motion.div
                            key={index}
                            className="bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-500 border border-gray-100 overflow-hidden cursor-pointer"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            whileHover={{ y: -4 }}
                            onClick={() => onOpenDetails && onOpenDetails(product)}
                          >
                            <div className="flex items-center p-4 space-x-4 relative">
                              {isInactive && isAdmin && (
                                <div className={`absolute top-2 left-4 z-30 ${currStatusConfig} text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1 border`}>
                                  <EyeOff className="w-3 h-3" />
                                  {status}
                                </div>
                              )}
                              <div className="relative w-24 h-24 flex-shrink-0 overflow-hidden rounded-lg">
                                <img
                                  src={product.__activeImage || product["image-url"]}
                                  alt={product["product-title"]}
                                  className="w-full h-full object-cover"
                                />
                                {product["old-price"] !== product["new-price"] && (
                                  <div className="absolute top-1 left-1 bg-red-500 text-white px-1 py-0.5 rounded text-xs font-semibold">
                                    {calculateDiscount(
                                      parseInt(product["old-price"]),
                                      parseInt(product["new-price"])
                                    )}
                                    %
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-gray-900 mb-1 truncate">
                                  {product["product-title"]}
                                </h3>
                                {/* Variant thumbnails */}
                                {Array.isArray(product.raw?.classification?.variants) &&
                                  product.raw.classification.variants.length > 0 && (
                                    <div className="mt-1 flex items-center gap-2 overflow-x-auto">
                                      {product.raw.classification.variants
                                        .slice(0, 6)
                                        .map((v, vi) => {
                                          const thumb =
                                            Array.isArray(v.images) && v.images.length > 0
                                              ? v.images[0]
                                              : null;
                                          if (!thumb) return null;
                                          return (
                                            <div
                                              key={vi}
                                              className="w-7 h-7 rounded border border-gray-200 hover:border-primary-400 overflow-hidden flex-shrink-0 cursor-pointer"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                product.__activeImage = thumb;
                                                setSortedProducts((prev) => {
                                                  const next = [...prev];
                                                  return next;
                                                });
                                              }}
                                            >
                                              <img
                                                src={thumb}
                                                alt={v.name || `variant-${vi}`}
                                                className="w-full h-full object-cover"
                                              />
                                            </div>
                                          );
                                        })}
                                    </div>
                                  )}
                                <div className="flex items-center space-x-3 mb-2">
                                  {product.raw?.inventory?.availableQuantity === 0 ? (
                                    <span className="text-lg font-bold text-red-500">Out of Stock</span>
                                  ) : (
                                    <>
                                      <span className="text-lg font-bold text-gray-900">
                                        {formatPrice(product["new-price"])}
                                      </span>
                                      {product["old-price"] !== product["new-price"] && (
                                        <span className="text-sm text-gray-500 line-through">
                                          {formatPrice(product["old-price"])}
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onAddToWishlist(product);
                                  }}
                                  className={`p-2 rounded-full transition-all duration-200 ${isInWishlist(product)
                                    ? "bg-pink-500 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-pink-50 hover:text-pink-500"
                                    }`}
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill={isInWishlist(product) ? "currentColor" : "none"}
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                                    />
                                  </svg>
                                </button>
                                <button
                                  type="button"
                                  disabled={product.raw?.inventory?.availableQuantity === 0}
                                  onClick={async (e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleAddToCart(product);
                                  }}
                                  className={product.raw?.inventory?.availableQuantity === 0 ? "bg-gray-100 text-gray-400 py-3 px-6 rounded-xl font-semibold cursor-not-allowed flex items-center space-x-2 border border-gray-200" : `bg-gradient-to-r from-primary-600 to-primary-700 text-white py-3 px-6 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all duration-300 font-semibold hover:scale-105 hover:shadow-xl group relative overflow-hidden flex items-center space-x-2`}
                                >
                                  <div className={`absolute inset-0 bg-gradient-to-r from-primary-500 to-primary-600 transition-opacity duration-300 opacity-0 group-hover:opacity-100`}></div>
                                  <ShoppingCart className="w-4 h-4 relative z-10 group-hover:animate-bounce" />
                                  <span className="relative z-10">
                                    {product.raw?.inventory?.availableQuantity === 0 ? "Out of Stock" : "Add to Cart"}
                                  </span>
                                  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}





                    </motion.div>
                  )}

                  {/* Pagination bottom */}
                  <div className="flex items-center justify-between mt-6 text-sm text-gray-600">
                    <div>
                      Showing <span className="font-medium text-gray-900">{currentStart + 1}</span> to <span className="font-medium text-gray-900">{currentEnd}</span> of <span className="font-medium text-gray-900">{totalResults}</span> results
                    </div>
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onChange={(p) => {
                        setCurrentPage(p);
                        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={`fixed bottom-8 right-8 z-50 bg-primary-600 hover:bg-primary-700 text-white p-4 rounded-full shadow-2xl shadow-primary-600/30 transition-all duration-500 ease-in-out hover:scale-110 active:scale-95 flex items-center justify-center transform ${showScrollTop && !showFilters ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-20 opacity-0 pointer-events-none'
            }`}
          aria-label="Scroll to top"
        >
          <ArrowUp size={24} />
        </button>
      </div>
    </div >
  );
};

// Filter Panel Component
const FilterPanel = ({
  priceRange,
  setPriceRange,
  minPrice,
  maxPrice,
  selectedBrands,
  handleBrandToggle,
  brandQuery,
  setBrandQuery,
  selectedProductTypes,
  handleProductTypeToggle,
  selectedCategories,
  handleCategoryToggle,
  selectedSubcategories,
  handleSubcategoryToggle,
  selectedSubSubcategories,
  handleSubSubcategoryToggle,
  selectedPowerRanges,
  handlePowerRangeToggle,
  selectedColors,
  handleColorToggle,
  selectedSizes,
  handleSizeToggle,
  selectedMaterials,
  handleMaterialToggle,
  selectedCertifications,
  handleCertificationToggle,
  selectedWarranties,
  handleWarrantyToggle,
  showOnlyDiscounted,
  setShowOnlyDiscounted,
  selectedDiscountBucket,
  setSelectedDiscountBucket,
  showOnlyInStock,
  setShowOnlyInStock,
  brands,
  productTypes,
  categories,
  subcategories,
  subSubcategories,
  powerRanges,
  colors,
  sizes,
  materials,
  certifications,
  warranties,
  clearAllFilters,
  activeFiltersCount = 0,
  subcategorySectionRef,
  isMobile,
  productSearchQuery,
  setProductSearchQuery,
  categoryLabel
}) => {
  const [showAllBrands, setShowAllBrands] = React.useState(false);
  const [showAllProductTypes, setShowAllProductTypes] = React.useState(false);
  const [showAllSubcategories, setShowAllSubcategories] = React.useState(false);
  const [showAllSubSubcategories, setShowAllSubSubcategories] = React.useState(false);
  const [showAllPowerRanges, setShowAllPowerRanges] = React.useState(false);
  const [showAllColors, setShowAllColors] = React.useState(false);
  const [showAllSizes, setShowAllSizes] = React.useState(false);
  const [showAllMaterials, setShowAllMaterials] = React.useState(false);
  const [showAllCertifications, setShowAllCertifications] = React.useState(false);
  const [showAllWarranties, setShowAllWarranties] = React.useState(false);

  const filteredBrands = brands.filter(b => b.toLowerCase().includes(brandQuery.toLowerCase()));
  const visibleBrands = showAllBrands ? filteredBrands : filteredBrands.slice(0, 5);
  const visibleProductTypes = showAllProductTypes ? productTypes : productTypes.slice(0, 5);
  const visibleSubcategories = showAllSubcategories ? subcategories : subcategories.slice(0, 5);
  const visibleSubSubcategories = showAllSubSubcategories ? subSubcategories : subSubcategories.slice(0, 5);
  const visiblePowerRanges = showAllPowerRanges ? powerRanges : powerRanges.slice(0, 5);
  const visibleColors = showAllColors ? colors : colors.slice(0, 5);
  const visibleSizes = showAllSizes ? sizes : sizes.slice(0, 5);
  const visibleMaterials = showAllMaterials ? materials : materials.slice(0, 5);
  const visibleCertifications = showAllCertifications ? certifications : certifications.slice(0, 5);
  const visibleWarranties = showAllWarranties ? warranties : warranties.slice(0, 5);

  const FilterSection = ({ title, showSearch, searchValue, onSearchChange, items, selectedItems, onToggle, showMore, onShowMore, hasMore }) => (
    <div className="border-b border-gray-100 pb-4 mb-4 lg:pb-6 lg:mb-6">
      <h3 className="text-sm font-bold text-gray-900 mb-3 lg:mb-4 flex items-center justify-between">
        {title}
        <span className="text-[10px] lg:text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{items.length || 0}</span>
      </h3>
      {showSearch && (
        <div className="relative mb-3 lg:mb-4">
          <input
            type="text"
            value={searchValue}
            onChange={onSearchChange}
            placeholder={`Search ${title.toLowerCase()}`}
            className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-gray-50 text-xs min-[375px]:text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-none"
          />
        </div>
      )}
      <div className="space-y-2 min-[375px]:space-y-2.5 max-h-60 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
        {items.map((item) => (
          <label key={item} className="flex items-center cursor-pointer group select-none">
            <div className="relative">
              <input
                type="checkbox"
                checked={selectedItems.includes(item)}
                onChange={() => onToggle(item)}
                className="sr-only"
              />
              <div className={`w-4 h-4 min-[375px]:w-5 min-[375px]:h-5 border-2 rounded-md flex items-center justify-center transition-all duration-200 ${selectedItems.includes(item)
                ? 'bg-primary-600 border-primary-600 shadow-sm'
                : 'border-gray-300 bg-white group-hover:border-primary-400'
                }`}>
                <Check className={`w-3 h-3 min-[375px]:w-3.5 min-[375px]:h-3.5 text-white transition-transform duration-200 ${selectedItems.includes(item) ? 'scale-100' : 'scale-0'}`} strokeWidth={3} />
              </div>
            </div>
            <span className={`ml-2.5 min-[375px]:ml-3 text-xs min-[375px]:text-sm transition-colors duration-200 ${selectedItems.includes(item) ? 'text-gray-900 font-medium' : 'text-gray-600 group-hover:text-gray-900'}`}>
              {item}
            </span>
          </label>
        ))}
        {items.length === 0 && searchValue && (
          <div className="text-xs text-gray-500 italic py-2">No matches found</div>
        )}
      </div>
      {hasMore && (
        <button
          onClick={onShowMore}
          className="mt-3 text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 transition-colors"
        >
          {showMore ? 'Show less' : 'Show more'}
          <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${showMore ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-1">
      {/* Header */}
      {!isMobile && (
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-bold text-gray-900">Filters</h2>
          </div>
          {activeFiltersCount > 0 && (
            <button
              onClick={clearAllFilters}
              className="text-xs font-semibold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-full transition-colors"
            >
              Clear All ({activeFiltersCount})
            </button>
          )}
        </div>
      )}

      {/* Product Search */}
      <div className="border-b border-gray-100 pb-6 mb-6">
        <h3 className="text-sm font-bold text-gray-900 mb-4">Search Products</h3>
        <div className="relative group">
          <input
            type="text"
            value={productSearchQuery}
            onChange={(e) => setProductSearchQuery(e.target.value)}
            placeholder="Keyword, model, etc."
            className="w-full px-4 py-2.5 pl-10 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-none group-hover:bg-white group-hover:shadow-sm"
          />
          <svg
            className="absolute left-3 top-3 w-4 h-4 text-gray-400 group-hover:text-primary-500 transition-colors"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {productSearchQuery && (
            <button
              onClick={() => setProductSearchQuery('')}
              className="absolute right-3 top-3 text-gray-400 hover:text-red-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>



      {/* Price Range */}
      <div className="border-b border-gray-100 pb-6 mb-6">
        <h3 className="text-sm font-bold text-gray-900 mb-4">Price Range</h3>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[500, 1000, 2000, 5000, 10000].filter((t) => t >= minPrice && t <= maxPrice).map((threshold) => (
              <button
                key={threshold}
                onClick={() => setPriceRange([minPrice, threshold])}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${priceRange[0] === minPrice && priceRange[1] === threshold
                  ? 'bg-primary-600 text-white border-primary-600 shadow-md shadow-primary-500/30'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-600'
                  }`}
              >
                Under ₹{threshold.toLocaleString('en-IN')}
              </button>
            ))}
            <button
              onClick={() => setPriceRange([minPrice, maxPrice])}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${priceRange[0] === minPrice && priceRange[1] === maxPrice
                ? 'bg-primary-600 text-white border-primary-600 shadow-md shadow-primary-500/30'
                : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-600'
                }`}
            >
              Any Price
            </button>
          </div>
        </div>
      </div>

      {/* Generated Filter Sections */}
      {brands.length > 0 && (
        <FilterSection
          title="Brands"
          showSearch={true}
          searchValue={brandQuery}
          onSearchChange={(e) => setBrandQuery(e.target.value)}
          items={visibleBrands}
          selectedItems={selectedBrands}
          onToggle={handleBrandToggle}
          showMore={showAllBrands}
          onShowMore={() => setShowAllBrands(!showAllBrands)}
          hasMore={filteredBrands.length > 5}
        />
      )}

      {categories.length > 1 && (
        <FilterSection
          title="Categories"
          items={categories}
          selectedItems={selectedCategories}
          onToggle={handleCategoryToggle}
        />
      )}

      {subcategories.length > 0 && selectedSubcategories.length === 0 && !(subcategories.length === 1 && subcategories[0].toLowerCase() === (categoryLabel || '').toLowerCase()) && (
        <div ref={subcategorySectionRef}>
          <FilterSection
            title="Subcategories"
            items={visibleSubcategories}
            selectedItems={selectedSubcategories}
            onToggle={handleSubcategoryToggle}
            showMore={showAllSubcategories}
            onShowMore={() => setShowAllSubcategories(!showAllSubcategories)}
            hasMore={subcategories.length > 5}
          />
        </div>
      )}

      {subSubcategories.length > 0 && (
        <FilterSection
          title="Type"
          items={visibleSubSubcategories}
          selectedItems={selectedSubSubcategories}
          onToggle={handleSubSubcategoryToggle}
          showMore={showAllSubSubcategories}
          onShowMore={() => setShowAllSubSubcategories(!showAllSubSubcategories)}
          hasMore={subSubcategories.length > 5}
        />
      )}

      {powerRanges.length > 0 && (
        <FilterSection
          title="Power"
          items={visiblePowerRanges}
          selectedItems={selectedPowerRanges}
          onToggle={handlePowerRangeToggle}
          showMore={showAllPowerRanges}
          onShowMore={() => setShowAllPowerRanges(!showAllPowerRanges)}
          hasMore={powerRanges.length > 5}
        />
      )}

      {/* Colors - Custom rendering for visual indicators if needed, but using standard list for now */}
      {colors.length > 0 && (
        <FilterSection
          title="Color"
          items={visibleColors}
          selectedItems={selectedColors}
          onToggle={handleColorToggle}
          showMore={showAllColors}
          onShowMore={() => setShowAllColors(!showAllColors)}
          hasMore={colors.length > 5}
        />
      )}

      {materials.length > 0 && (
        <FilterSection
          title="Material"
          items={visibleMaterials}
          selectedItems={selectedMaterials}
          onToggle={handleMaterialToggle}
          showMore={showAllMaterials}
          onShowMore={() => setShowAllMaterials(!showAllMaterials)}
          hasMore={materials.length > 5}
        />
      )}

      {/* Discount Buckets */}
      <div className="border-b border-gray-100 pb-6 mb-6">
        <h3 className="text-sm font-bold text-gray-900 mb-4">Minimum Discount</h3>
        <div className="space-y-2.5">
          {[0, 10, 25, 50].map((d) => (
            <label key={d} className="flex items-center cursor-pointer group">
              <div className="relative">
                <input
                  type="radio"
                  name="discountBucket"
                  checked={selectedDiscountBucket === d}
                  onChange={() => setSelectedDiscountBucket(d)}
                  className="sr-only"
                />
                <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center transition-all duration-200 ${selectedDiscountBucket === d
                  ? 'bg-primary-600 border-primary-600'
                  : 'border-gray-300 bg-white group-hover:border-primary-400'
                  }`}>
                  <div className={`w-2 h-2 rounded-full bg-white transition-transform duration-200 ${selectedDiscountBucket === d ? 'scale-100' : 'scale-0'}`} />
                </div>
              </div>
              <span className={`ml-3 text-sm transition-colors duration-200 ${selectedDiscountBucket === d ? 'text-gray-900 font-medium' : 'text-gray-600 group-hover:text-gray-900'}`}>
                {d === 0 ? 'Any Discount' : `${d}% or more`}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability & Discount Options */}
      <div className="border-b border-gray-100 pb-6 mb-6 overflow-hidden">
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-primary-100 hover:shadow-sm cursor-pointer transition-all duration-200 group">
            <span className="text-sm font-medium text-gray-700 group-hover:text-primary-700">On Sale Only</span>
            <div className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${showOnlyDiscounted ? 'bg-primary-600' : 'bg-gray-200'}`}>
              <input
                type="checkbox"
                checked={showOnlyDiscounted}
                onChange={(e) => setShowOnlyDiscounted(e.target.checked)}
                className="sr-only"
              />
              <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition duration-200 ease-in-out ${showOnlyDiscounted ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-primary-100 hover:shadow-sm cursor-pointer transition-all duration-200 group">
            <span className="text-sm font-medium text-gray-700 group-hover:text-primary-700">In Stock Only</span>
            <div className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${showOnlyInStock ? 'bg-primary-600' : 'bg-gray-200'}`}>
              <input
                type="checkbox"
                checked={showOnlyInStock}
                onChange={(e) => setShowOnlyInStock(e.target.checked)}
                className="sr-only"
              />
              <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition duration-200 ease-in-out ${showOnlyInStock ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};

// Pagination Component
const Pagination = ({ currentPage, totalPages, onChange }) => {
  const go = (p) => onChange(Math.min(Math.max(1, p), totalPages));
  const pages = [];
  const start = Math.max(1, currentPage - 1); // Reduced range for mobile
  const end = Math.min(totalPages, currentPage + 1); // Reduced range for mobile
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 min-[375px]:gap-2 py-6 sm:py-8">
      <button
        onClick={() => go(currentPage - 1)}
        className="px-2 min-[375px]:px-3 py-1.5 min-[375px]:py-2 rounded-lg text-xs min-[375px]:text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-600 hover:border-primary-200 disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 transition-all duration-300 shadow-sm"
        disabled={currentPage === 1}
      >
        Prev
      </button>

      {start > 1 && (
        <>
          <button onClick={() => go(1)} className={`w-8 h-8 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center rounded-lg text-xs min-[375px]:text-sm font-semibold transition-all duration-300 ${currentPage === 1 ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30 font-bold transform scale-105' : 'bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-600 border border-gray-200 hover:border-primary-200'}`}>1</button>
          {start > 2 && <span className="px-0.5 text-gray-400 text-xs">...</span>}
        </>
      )}

      {pages.map(p => (
        <button
          key={p}
          onClick={() => go(p)}
          className={`w-8 h-8 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center rounded-lg text-xs min-[375px]:text-sm font-semibold transition-all duration-300 ${currentPage === p ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30 font-bold transform scale-105' : 'bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-600 border border-gray-200 hover:border-primary-200'}`}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-0.5 text-gray-400 text-xs">...</span>}
          <button onClick={() => go(totalPages)} className={`w-8 h-8 min-[375px]:w-10 min-[375px]:h-10 flex items-center justify-center rounded-lg text-xs min-[375px]:text-sm font-semibold transition-all duration-300 ${currentPage === totalPages ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30 font-bold transform scale-105' : 'bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-600 border border-gray-200 hover:border-primary-200'}`}>{totalPages}</button>
        </>
      )}

      <button
        onClick={() => go(currentPage + 1)}
        className="px-2 min-[375px]:px-3 py-1.5 min-[375px]:py-2 rounded-lg text-xs min-[375px]:text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-600 hover:border-primary-200 disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 transition-all duration-300 shadow-sm"
        disabled={currentPage === totalPages}
      >
        Next
      </button>
    </div>
  );
};

export default CategoryListPage;



