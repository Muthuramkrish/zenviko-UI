import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Heart,
  ShoppingCart,
  ArrowLeft,
  Minus,
  Plus,
  Share2,
  FileText,
  Truck,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner";

import {
  useReducedMotion,
  getAnimationClasses,
} from "../hooks/useReducedMotion";
import { getProductDetails } from "../api/product.js";
import { useAuth } from "../context/AuthContext";
import ProductImageMagnifier from "../components/ProductImageMagnifier";
import ProductCard from "../components/ProductCard";
import ReviewList from "../components/ReviewList";
import ReviewFormModal from "../components/ReviewFormModal";
import * as reviewApi from "../api/reviewApi";
import { getVendors } from "../api/vendor";
import { MessageSquarePlus } from "lucide-react";
import StarRating from "../components/StarRating";

const ProductDetailsPage = ({
  product,
  onBack,
  onAddToCart,
  onAddToWishlist,
  favorites,
  cartItems,
  onOpenByProductId,
  allProducts = [],
}) => {
  const { currentUser } = useAuth();
  const isAdmin = ['staff', 'admin', 'manager', 'superadmin'].includes(currentUser?.role);

  // Scroll to top
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [product]);

  // State
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(null);
  const [activeTab, setActiveTab] = useState("specifications");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const variantsRef = useRef(null);
  const [variantsHighlighted, setVariantsHighlighted] = useState(false);
  const [vendorName, setVendorName] = useState(null);
  // Hooks

  const prefersReducedMotion = useReducedMotion();

  // Review System State
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [refreshReviews, setRefreshReviews] = useState(0);

  const handleReviewSubmit = async (data) => {
    // collection name might be needed contextually or handled by backend search
    // We pass what we know.
    await reviewApi.addReview({
      ...data,
      collection: product.collection || product.raw?.collection // pass collection if available
    });
    setRefreshReviews(prev => prev + 1);
  };

  // Data Extraction
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  // Fetch full details
  useEffect(() => {
    let isMounted = true;
    const fetchDetails = async () => {
      if (!product) return;
      const id = product["product-id"] || product.id || product._id;
      if (!id) return;

      setLoadingDetails(true);
      try {
        const data = await getProductDetails(id);
        if (isMounted && data) {
          // Handle various response structures { data: ... } or just ...
          const rawData = data.data || data;
          setFetchedProduct(rawData);
        }
      } catch (err) {
        console.error("Failed to fetch product details", err);
      } finally {
        if (isMounted) setLoadingDetails(false);
      }
    };
    fetchDetails();
    return () => { isMounted = false; };
  }, [product]);

  // Fetch Vendor Info
  useEffect(() => {
    let isMounted = true;
    const fetchVendorInfo = async () => {
      try {
        const vendors = await getVendors();
        if (isMounted && vendors) {
          // 1. Try matching by Vendor ID (Most Reliable)
          // Check fetchedProduct first (full details), then product prop
          const rawData = fetchedProduct || product?.raw || product;
          const vendorId = rawData?.vendorId || rawData?.vendor?._id;

          let foundVendor = null;

          if (vendorId) {
            foundVendor = vendors.find(v => v._id === vendorId || v.id === vendorId);
          }

          // 2. Fallback: Match by Product Name in Vendor's Product List
          if (!foundVendor) {
            const currentTitle = (rawData?.characteristics?.title || product["product-title"] || product.title || "").trim();
            if (currentTitle) {
              // Case-insensitive match to ensure we find the vendor even if casing differs
              foundVendor = vendors.find(v =>
                v.products?.some(p => (p.name || "").trim().toLowerCase() === currentTitle.toLowerCase())
              );
            }
          }

          if (foundVendor) {
            setVendorName(foundVendor.storeName || foundVendor.name);
          }
        }
      } catch (err) {
        console.error("Failed to fetch vendor info", err);
      }
    };

    // Only fetch if we have product data
    if (product || fetchedProduct) {
      fetchVendorInfo();
    }

    return () => { isMounted = false; };
  }, [product, fetchedProduct]);

  // Merge prop product with fetched raw data
  // If fetchedProduct exists, use it as 'raw', otherwise use product.raw
  const effectiveRaw = fetchedProduct || product.raw || {};

  // Data Extraction
  const raw = effectiveRaw;
  const status = raw.status || product.status || 'active';
  const isInactive = status !== 'active';

  const characteristics = raw.characteristics || product.characteristics || {};
  const images = characteristics.images?.primary || [product["image-url"]];
  const specsArray = characteristics.specifications || [];
  const description = characteristics.description || product.characteristics?.description || product["product-title"];
  const identifiers = raw.identifiers || product.identifiers || {};
  const anchor = product.anchor || raw.anchor || {};

  const pricing = raw.pricing || {};
  const inventory = raw.inventory || {};
  const classification = raw.classification || {};
  const attributes = classification.attributes || {};
  const documents = characteristics.documents || [];
  const reviews = raw.reviews || {};
  const averageRating = raw.reviews?.averageRating || raw.rating || 0;
  const reviewCount = raw.reviews?.reviewCount || raw.reviewCount || (Array.isArray(reviews) ? reviews.length : 0);

  // Discount / Pricing Logic (Standardized)
  const activeDiscountPercent = Number(pricing.discounts?.find(d => d.type === 'percentage' && d.isActive)?.value || 0);
  const rawBasePrice = Number(pricing.basePrice || 0);
  const rawComparePrice = Number(pricing.comparePrice || 0);

  let discountedPrice = rawBasePrice;
  let effectiveOldPriceIfDiscounted = null;

  if (activeDiscountPercent > 0) {
    // Active Discount: New Price = Discounted Base, Old Price = Base (Strikethrough)
    discountedPrice = rawBasePrice * (1 - activeDiscountPercent / 100);
    effectiveOldPriceIfDiscounted = rawBasePrice;
  } else {
    // No Discount: New Price = Base, Old Price = Compare Price (if set and higher)
    discountedPrice = rawBasePrice;
    effectiveOldPriceIfDiscounted = (rawComparePrice > rawBasePrice) ? rawComparePrice : null;
  }

  // Cart/Wishlist Status
  const isInWishlist = favorites.some(
    (fav) =>
      fav["product-id"] === product["product-id"] ||
      fav["product-title"] === product["product-title"]
  );
  const cartItem = cartItems.find(
    (item) =>
      item["product-id"] === product["product-id"] ||
      item["product-title"] === product["product-title"]
  );
  const cartQuantity = cartItem ? cartItem.quantity : 0;

  // Variants Logic
  const variants = useMemo(() => {
    const rawVariants = Array.isArray(classification.variants) ? classification.variants : [];
    return rawVariants.reduce((acc, v) => {
      const targetId = v?.productId || v?.id || v?.["product-id"] || v?.mappedProductId || v?.targetProductId;

      // Default to v.status if present, otherwise 'active' only if NOT linked.
      // If linked, we depend on the link resolution.
      let status = v?.status || 'active';

      if (targetId) {
        const linkedProd = allProducts.find(
          (p) => String(p.raw?.identifiers?.productId || p.identifiers?.productId || p.id || p._id || "") === String(targetId)
        );
        if (linkedProd) {
          status = linkedProd.status || linkedProd.raw?.status || "active";
        } else {
          // Linked product ID exists but product not found in allProducts list.
          // Assume it is inactive/unavailable/filtered out.
          status = 'inactive';
        }
      }

      const isActive = String(status).toLowerCase() === "active";

      // Admins see everything.
      // Customers ONLY see Active variants. 
      // Inactive, Draft, and Discontinued are hidden from customers.
      if (isAdmin || isActive) {
        acc.push({ ...v, _status: status });
      }
      return acc;
    }, []);
  }, [classification.variants, allProducts, isAdmin]);

  const variantsByType = useMemo(() => {
    const byType = new Map();
    variants.forEach((v, i) => {
      const key = v?.type || "Other";
      if (!byType.has(key)) byType.set(key, []);
      byType.get(key).push({ v, i });
    });
    return Array.from(byType.entries());
  }, [variants]);

  // Derived Display Data
  const selectedVariant = selectedVariantIndex !== null ? variants[selectedVariantIndex] : null;

  const displayedImages = selectedVariant && Array.isArray(selectedVariant.images) && selectedVariant.images.length > 0
    ? selectedVariant.images
    : images;

  const displayedPrice = selectedVariant && selectedVariant.price != null
    ? (typeof selectedVariant.price === 'object' ? selectedVariant.price.value : Number(selectedVariant.price))
    : Math.round(discountedPrice);

  const displayedOldPrice = selectedVariant && (selectedVariant.oldPrice || selectedVariant.comparePrice)
    ? (selectedVariant.oldPrice || selectedVariant.comparePrice)
    : effectiveOldPriceIfDiscounted;

  const displayedTitle = selectedVariant && selectedVariant.name
    ? `${product["product-title"]} — ${selectedVariant.name}`
    : product["product-title"];

  const displayedDescription = selectedVariant && selectedVariant.description
    ? selectedVariant.description
    : description;

  const displayedSpecs = (() => {
    if (!selectedVariant) return specsArray;
    if (Array.isArray(selectedVariant.specifications) && selectedVariant.specifications.length > 0) return selectedVariant.specifications;
    if (Array.isArray(selectedVariant?.characteristics?.specifications) && selectedVariant.characteristics.specifications.length > 0) return selectedVariant.characteristics.specifications;
    if (Array.isArray(selectedVariant.specs) && selectedVariant.specs.length > 0) return selectedVariant.specs;
    return specsArray;
  })();

  const displayedAttributes = selectedVariant && selectedVariant.attributes && Object.keys(selectedVariant.attributes).length > 0
    ? selectedVariant.attributes
    : attributes;
  const groupedSpecs = useMemo(() => {
    const groups = {};
    const addToGroup = (group, item) => {
      const g = group || "General";
      if (!groups[g]) groups[g] = [];
      groups[g].push(item);
    };

    // Attributes (General)
    Object.entries(displayedAttributes).forEach(([key, val]) => {
      addToGroup("General", {
        name: key.replace(/([A-Z])/g, ' $1').trim(),
        value: val,
        type: 'attribute'
      });
    });

    // Specs
    displayedSpecs.forEach(s => {
      addToGroup(s.group, {
        name: s.name,
        value: s.value,
        unit: s.unit,
        type: 'spec'
      });
    });

    return groups;
  }, [displayedAttributes, displayedSpecs]);
  const groupedSpecKeys = Object.keys(groupedSpecs);

  const isOutOfStock = (raw.inventory?.availableQuantity ?? inventory?.availableQuantity) === 0;

  // Variant Auto-Selection
  useEffect(() => {
    if (!Array.isArray(variants) || variants.length === 0) {
      setSelectedVariantIndex(null);
      return;
    }
    const currentId = String(product?.raw?.identifiers?.productId || product?.id || product?._id || "");
    const currentSku = String(product?.raw?.identifiers?.sku || product?.identifiers?.sku || "");

    if (!currentId && !currentSku) {
      setSelectedVariantIndex(null);
      return;
    }

    const idx = variants.findIndex((v) => {
      const vid = String(v?.productId || v?.id || v?.["product-id"] || v?.mappedProductId || v?.targetProductId || "");
      if (vid && currentId && vid === currentId) return true;
      const vSku = String(v?.sku || v?.identifiers?.sku || "");
      if (vSku && currentSku && vSku === currentSku) return true;
      return false;
    });

    if (idx !== -1) {
      setSelectedVariantIndex(idx);
      setSelectedImage(0);
    } else {
      setSelectedVariantIndex(null);
    }
  }, [product, variants]);

  // Suggested Products Logic
  const suggestedProducts = useMemo(() => {
    if (!allProducts || allProducts.length === 0) return [];

    const currentId = product["product-id"] || product.id || product._id;

    // Filter out current product
    const otherProducts = allProducts.filter(p =>
      (p["product-id"] || p.id || p._id) !== currentId
    );

    let suggestions = [];

    // 1. Same Sub-Subcategory (Priority)
    const cSubSub = anchor.subSubcategory;
    if (cSubSub) {
      suggestions = otherProducts.filter(p => {
        const pSubSub = p.raw?.anchor?.subSubcategory || p.anchor?.subSubcategory;
        return pSubSub && pSubSub === cSubSub;
      });
    }

    // 2. Same Subcategory (if not enough)
    if (suggestions.length < 10) {
      const cSub = anchor.subcategory;
      if (cSub) {
        const moreSub = otherProducts.filter(p => {
          if (suggestions.includes(p)) return false;
          const pSub = p.raw?.anchor?.subcategory || p.anchor?.subcategory || p.subcategory;
          return pSub && pSub === cSub;
        });
        suggestions = [...suggestions, ...moreSub];
      }
    }

    // 3. Same Category (if not enough)
    if (suggestions.length < 10) {
      const cCat = product.category || raw.classification?.category || anchor.category;
      if (cCat) {
        const moreCat = otherProducts.filter(p => {
          if (suggestions.includes(p)) return false;
          const pCat = p.category || p.classification?.category || p.raw?.anchor?.category;
          return pCat && pCat === cCat;
        });
        suggestions = [...suggestions, ...moreCat];
      }
    }

    // 4. Fallback (if still low) - just fill with others
    if (suggestions.length < 10) {
      const remaining = otherProducts.filter(p => !suggestions.includes(p));
      suggestions = [...suggestions, ...remaining];
    }

    return suggestions.slice(0, 10);
  }, [allProducts, product, anchor, raw]);

  // Handlers
  const handleAddToCart = async () => {
    // When adding to cart, pass the effective prices
    const productWithUpdatedPrice = {
      ...product,
      raw: effectiveRaw,
      "new-price": String(displayedPrice),
      "old-price": displayedOldPrice ? String(displayedOldPrice) : undefined,
      "discount-percentage": activeDiscountPercent,
      "promotion-text": raw.marketing?.promotionText
    };
    setIsGlobalLoading(true);
    try {
      await onAddToCart(productWithUpdatedPrice, quantity);
    } catch (error) {
      console.error("Error adding to cart:", error);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleAddToWishlist = () => {
    onAddToWishlist(product);
  };

  const handleQuantityChange = (newQuantity) => {
    const minQty = 1;
    const maxQty = product?.raw?.inventory?.availableQuantity ??
      (product?.raw?.inventory?.availableQuantity === 0 ? 0 : undefined) ??
      inventory?.availableQuantity ??
      undefined;
    const clamped = Math.max(minQty, maxQty != null ? Math.min(newQuantity, maxQty) : newQuantity);
    if (clamped >= 1) setQuantity(clamped);
  };

  // Scroll Logic for Suggested Products
  const suggestedSliderRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScrollButtons = useCallback(() => {
    const container = suggestedSliderRef.current;
    if (container) {
      const { scrollLeft, scrollWidth, clientWidth } = container;
      // Use a small buffer (e.g., 5px) to avoid precision issues
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
    }
  }, []);

  useEffect(() => {
    const container = suggestedSliderRef.current;
    if (container) {
      container.addEventListener('scroll', checkScrollButtons);
      window.addEventListener('resize', checkScrollButtons);
      // Initial check
      checkScrollButtons();
    }
    return () => {
      if (container) container.removeEventListener('scroll', checkScrollButtons);
      window.removeEventListener('resize', checkScrollButtons);
    };
  }, [suggestedProducts, checkScrollButtons]);

  const scrollLeft = useCallback(() => {
    const container = suggestedSliderRef.current;
    if (container) {
      container.scrollBy({ left: -300, behavior: 'smooth' });
      // Update buttons shortly after scroll starts/ends
      setTimeout(checkScrollButtons, 500);
    }
  }, [checkScrollButtons]);

  const scrollRight = useCallback(() => {
    const container = suggestedSliderRef.current;
    if (container) {
      container.scrollBy({ left: 300, behavior: 'smooth' });
      setTimeout(checkScrollButtons, 500);
    }
  }, [checkScrollButtons]);

  const navigateTo = (type, value) => {
    if (!value) return;
    let hash;
    const baseSubcategory = anchor.subcategory ? encodeURIComponent(anchor.subcategory) : "";
    const encodedValue = encodeURIComponent(value);
    if (type === "subcategory" || !baseSubcategory) {
      hash = `#category/${encodeURIComponent(value)}`;
    } else {
      hash = `#category/${baseSubcategory}/filter/${type}/${encodedValue}`;
    }
    if (window && window.location) {
      window.location.hash = hash;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Global Loading Overlay */}
      {isGlobalLoading && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="bg-white/90 backdrop-blur-md p-8 rounded-2xl shadow-2xl flex flex-col items-center">
            <LoadingSpinner size="lg" color="primary" showText={true} text="Adding to Cart..." />
          </div>
        </div>
      )}
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Navbar Placeholder / Back Button */}
      {/* Header (Always at the top) */}
      <motion.div
        className="bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-100 sticky top-0 z-20"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl 2xl:max-w-8xl 3xl:max-w-[2500px] mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12 xs:h-14 md:h-16">
            <button
              onClick={() => window.history.back()}
              className={`flex items-center text-gray-600 hover:text-gray-900 transition-all duration-500 text-[10px] xs:text-xs sm:text-sm md:text-base hover:scale-110 group bg-white/50 backdrop-blur-sm rounded-lg xs:rounded-xl px-1.5 xs:px-2 sm:px-4 py-1 xs:py-1.5 sm:py-2 hover:bg-white/80 hover:shadow-lg border border-gray-200/50 hover:border-gray-300 min-h-[40px] xs:min-h-[44px] ${getAnimationClasses(
                "animate-slide-in-left",
                "",
                prefersReducedMotion
              )}`}
            >
              <ArrowLeft className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 mr-0.5 xs:mr-1 sm:mr-2 group-hover:-translate-x-1 group-hover:scale-110 transition-all duration-300" />
              <span className="inline font-medium text-[10px] xs:text-xs sm:text-sm">Back</span>
            </button>
            <div
              className={`flex items-center space-x-1.5 xs:space-x-2 sm:space-x-4 ${getAnimationClasses(
                "animate-slide-in-right",
                "",
                prefersReducedMotion
              )}`}
            >
              <a
                href="#wishlist"
                onClick={(e) => {
                  e.preventDefault();
                  handleAddToWishlist();
                }}
                className={`p-1.5 xs:p-2 rounded-lg xs:rounded-xl transition-all duration-500 hover:scale-110 group relative overflow-hidden min-h-[40px] xs:min-h-[44px] min-w-[40px] xs:min-w-[44px] flex items-center justify-center ${isInWishlist
                  ? "text-red-500 bg-gradient-to-r from-red-50 to-pink-50 shadow-lg border border-red-200 animate-pulse"
                  : "text-gray-400 hover:text-red-500 hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 hover:shadow-lg border border-gray-200 hover:border-red-200"
                  }`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <Heart
                  className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 relative z-10 transition-all duration-300 group-hover:scale-110 group-hover:animate-bounce"
                  fill={isInWishlist ? "currentColor" : "none"}
                />
              </a>
              <a
                href="#cart"
                onClick={(e) => {
                  e.preventDefault();
                  if (!isOutOfStock) handleAddToCart();
                }}
                className={`flex items-center justify-center px-2 xs:px-3 sm:px-4 md:px-6 py-1.5 xs:py-2 text-white rounded-lg xs:rounded-xl transition-all duration-500 text-[10px] xs:text-xs sm:text-sm md:text-base hover:scale-110 hover:shadow-2xl group relative overflow-hidden border min-h-[40px] xs:min-h-[44px] ${isOutOfStock
                  ? "bg-gray-400 cursor-not-allowed border-gray-400"
                  : "bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 border-primary-500/20 hover:border-primary-400/40"
                  }`}
              >
                {!isOutOfStock && (
                  <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-primary-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                )}
                {!isOutOfStock && (
                  <ShoppingCart className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 mr-0.5 xs:mr-1 sm:mr-2 relative z-10 group-hover:animate-bounce group-hover:scale-110 transition-all duration-300" />
                )}
                {/* Optimized label for 320px screen: using 'Cart' instead of 'Add to Cart' */}
                <span className="relative z-10 font-semibold hidden sm:inline">
                  {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                </span>
                <span className="relative z-10 font-semibold inline sm:hidden">
                  {isOutOfStock ? "OOS" : "Cart"}
                </span>
                {!isOutOfStock && cartQuantity > 0 && (
                  <span className="ml-1 xs:ml-2 bg-white text-primary-600 text-[9px] xs:text-[10px] md:text-xs rounded-full w-3.5 h-3.5 xs:w-4 xs:h-4 md:w-5 md:h-5 flex items-center justify-center animate-bounce relative z-10 font-bold shadow-sm">
                    {cartQuantity}
                  </span>
                )}
                {!isOutOfStock && (
                  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                )}
              </a>
            </div>
          </div>
        </div>
      </motion.div>

      <main className="max-w-7xl 2xl:max-w-8xl 3xl:max-w-[2500px] mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8 py-2 xs:py-4 sm:py-8">
        {/* Breadcrumbs */}
        <nav className="flex flex-wrap items-center text-xs xs:text-sm text-gray-500 mb-2 xs:mb-4 gap-y-1">
          <span className="hover:text-gray-900 cursor-pointer transition-colors" onClick={() => navigateTo('home', 'home')}>Home</span>
          {anchor.subcategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 xs:w-4 xs:h-4 mx-1.5 xs:mx-2 flex-shrink-0" />
              <span className="hover:text-primary-600 cursor-pointer font-medium transition-colors" onClick={() => navigateTo('subcategory', anchor.subcategory)}>{anchor.subcategory}</span>
            </>
          )}
          {anchor.subSubcategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 xs:w-4 xs:h-4 mx-1.5 xs:mx-2 flex-shrink-0" />
              <span className="hover:text-primary-600 cursor-pointer font-medium transition-colors" onClick={() => navigateTo('sub-subcategory', anchor.subSubcategory)}>{anchor.subSubcategory}</span>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 xs:w-4 xs:h-4 mx-1.5 xs:mx-2 flex-shrink-0" />
          <span className="text-gray-900 font-medium">{product["product-title"]}</span>
        </nav>

        <motion.div
          className="lg:grid lg:grid-cols-2 lg:gap-12 xl:gap-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, staggerChildren: 0.2 }}
        >
          {/* Mobile Title Block - Visible only on mobile */}
          <div className="lg:hidden mb-2 block">
            <div className="mb-1 flex items-center justify-between">
              <div>
                {anchor.brand && (
                  <span className="text-sm font-semibold text-primary-600 uppercase tracking-wide cursor-pointer hover:underline" onClick={() => navigateTo("brand", anchor.brand)}>
                    {anchor.brand}
                  </span>
                )}
              </div>
            </div>

            <h1 className="text-xl xs:text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mb-1">
              {typeof displayedTitle === 'object' ? JSON.stringify(displayedTitle) : displayedTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-2 text-sm">
              {identifiers?.mpn && (
                <span className="font-mono font-semibold text-gray-900 select-all bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                  {identifiers.mpn}
                </span>
              )}
            </div>

            {/* Sold by - Mobile */}
            {vendorName && (
              <div className="mb-3 text-sm text-gray-500 font-medium">
                Seller: <span className="text-primary-700 font-semibold">{vendorName}</span>
              </div>
            )}

            {/* Short Description (Near MPN - Mobile) */}
            {displayedDescription && (
              <div className="mb-4">
                <div
                  className={`text-sm text-gray-600 leading-relaxed ${!isDescriptionExpanded ? 'line-clamp-3' : ''
                    }`}
                >
                  {typeof displayedDescription === 'string' && /<\/[a-z][\s\S]*>/i.test(displayedDescription) ? (
                    <div dangerouslySetInnerHTML={{ __html: displayedDescription }} />
                  ) : (
                    <p className="whitespace-pre-line">{displayedDescription}</p>
                  )}
                </div>
                {(displayedDescription.length > 200) && (
                  <button
                    onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    className="text-primary-600 font-medium text-xs mt-1 hover:underline focus:outline-none"
                  >
                    {isDescriptionExpanded ? "Show Less" : "Read More"}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Left Column: Images */}
          <motion.div className="space-y-4" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <div className="aspect-square bg-white rounded-2xl border border-gray-200 relative group z-10">
              <ProductImageMagnifier
                src={displayedImages[selectedImage]}
                alt={displayedTitle}
              />
              {isOutOfStock && (
                <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-[4px] z-30 flex items-center justify-center group-hover:bg-gray-950/60 transition-all duration-500 rounded-2xl pointer-events-none">
                  <div className="transform -rotate-12 group-hover:rotate-0 hover:scale-110 transition-all duration-500 ease-out cursor-default pointer-events-auto">
                    <div className="relative overflow-hidden border-[3px] border-white/50 px-8 py-3 rounded-xl bg-black/40 backdrop-blur-xl shadow-2xl hover:border-white/80 transition-colors group/badge">

                      {/* Moving Shine Effect */}
                      <div className="absolute inset-0 translate-x-[-100%] animate-[shimmer_3s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"></div>

                      <span className="relative z-10 font-black tracking-[0.2em] uppercase text-2xl text-transparent bg-clip-text bg-gradient-to-r from-gray-200 via-white to-gray-200 animate-shine bg-[length:200%_auto]">
                        Sold Out
                      </span>
                    </div>
                  </div>
                </div>
              )}
              {/* Correctly show badge based on activeDiscountPercent */}
              {activeDiscountPercent > 0 && !isOutOfStock && (
                <div className="absolute top-4 right-4 bg-primary-600 text-white px-3 py-1 text-xs font-bold rounded-full z-30">
                  {Math.round(activeDiscountPercent)}% OFF
                </div>
              )}
            </div>

            {displayedImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 xs:gap-3">
                {displayedImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`aspect-square bg-white rounded-lg border overflow-hidden p-1 transition-all ${selectedImage === idx ? 'border-primary-600 ring-2 ring-primary-100' : 'border-gray-200 hover:border-gray-300'}`}
                  >
                    <img src={img} alt={`View ${idx + 1}`} className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}

            {/* Quick Benefits for Mobile */}
            <div className="grid grid-cols-1 xxs:grid-cols-2 gap-2 xs:gap-3 lg:hidden mt-2 xs:mt-3">
              <div className="flex items-center gap-2 xs:gap-3 p-2 xs:p-3 bg-primary-50/50 rounded-xl border border-primary-100">
                <Truck className="w-4 h-4 xs:w-5 xs:h-5 text-primary-600 flex-shrink-0" />
                <div className="text-[10px] xs:text-xs">
                  <p className="font-semibold text-gray-900 whitespace-nowrap">Fast Delivery</p>
                  <p className="text-gray-500 line-clamp-1">Ships within 24h</p>
                </div>
              </div>
              <div className="flex items-center gap-2 xs:gap-3 p-2 xs:p-3 bg-green-50/50 rounded-xl border border-green-100">
                <ShieldCheck className="w-4 h-4 xs:w-5 xs:h-5 text-green-600 flex-shrink-0" />
                <div className="text-[10px] xs:text-xs">
                  <p className="font-semibold text-gray-900 whitespace-nowrap">Warranty</p>
                  <p className="text-gray-500 line-clamp-1">
                    {(() => {
                      const warranty = displayedAttributes.warrantyPeriod;
                      if (warranty && typeof warranty === 'object') {
                        return `${warranty.value || ''} ${warranty.unit || ''}`;
                      }
                      return warranty || 'Standard';
                    })()}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Details */}
          <motion.div className="mt-2 lg:mt-0 flex flex-col h-full" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
            <div className="flex-1">

              {/* Admin Status Banner */}
              {isInactive && isAdmin && (
                (() => {
                  const statusConfig = {
                    draft: {
                      wrapper: "bg-yellow-50 border-yellow-500",
                      text: "text-yellow-800",
                      subtext: "text-yellow-700",
                      icon: "text-yellow-600"
                    },
                    discontinued: {
                      wrapper: "bg-red-50 border-red-500",
                      text: "text-red-800",
                      subtext: "text-red-700",
                      icon: "text-red-600"
                    },
                    inactive: {
                      wrapper: "bg-orange-50 border-orange-500",
                      text: "text-orange-800",
                      subtext: "text-orange-600",
                      icon: "text-orange-500"
                    }
                  };
                  const conf = statusConfig[status] || statusConfig.inactive;

                  return (
                    <div className={`${conf.wrapper} border-l-4 p-4 mb-4 rounded-r-lg shadow-sm`}>
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          <AlertCircle className={`h-5 w-5 ${conf.icon}`} aria-hidden="true" />
                        </div>
                        <div className="ml-3">
                          <p className={`text-sm ${conf.text} font-medium`}>
                            Product Status: <span className="uppercase font-bold">{status}</span>
                          </p>
                          <p className={`text-xs ${conf.subtext} mt-0.5`}>
                            Visible only to admins. Regular customers cannot see or purchase this item.
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Desktop Title Block - Hidden on mobile */}
              <div className="hidden lg:block">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    {anchor.brand && (
                      <span className="text-sm font-semibold text-primary-600 uppercase tracking-wide cursor-pointer hover:underline" onClick={() => navigateTo("brand", anchor.brand)}>
                        {anchor.brand}
                      </span>
                    )}
                  </div>
                </div>

                <h1 className="text-xl xs:text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mb-3 xs:mb-4">
                  {typeof displayedTitle === 'object' ? JSON.stringify(displayedTitle) : displayedTitle}
                </h1>
                {/* Professional Tech Specs Header */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-6 text-sm">
                  {identifiers?.mpn && (
                    <span className="font-mono font-semibold text-gray-900 select-all bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                      {identifiers.mpn}
                    </span>
                  )}

                  {/* Sold by - Desktop */}
                  {vendorName && (
                    <span className="text-gray-500 font-medium ml-4">
                      Seller: <span className="text-primary-700 font-semibold hover:underline cursor-pointer">{vendorName}</span>
                    </span>
                  )}
                </div>
                {/* Redundant Sold By section removed */}
              </div>

              {/* Short Description (Near MPN - Desktop) */}
              {displayedDescription && (
                <div className="mb-4">
                  <div
                    className={`text-sm text-gray-600 leading-relaxed ${!isDescriptionExpanded ? 'line-clamp-3' : ''
                      }`}
                  >
                    {typeof displayedDescription === 'string' && /<\/[a-z][\s\S]*>/i.test(displayedDescription) ? (
                      <div dangerouslySetInnerHTML={{ __html: displayedDescription }} />
                    ) : (
                      <p className="whitespace-pre-line">{displayedDescription}</p>
                    )}
                  </div>
                  {(displayedDescription.length > 200) && (
                    <button
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                      className="text-primary-600 font-medium text-xs mt-1 hover:underline focus:outline-none"
                    >
                      {isDescriptionExpanded ? "Show Less" : "Read More"}
                    </button>
                  )}
                </div>
              )
              }

              {/* Rating */}
              <div className="flex items-center gap-4 mb-2 flex-wrap">
                {reviewCount > 0 && (
                  <div className="flex items-center gap-2">
                    <StarRating rating={averageRating} size={4} />
                    <span className="text-xs xs:text-sm text-gray-500 font-medium">({averageRating.toFixed(1)}) • {reviewCount} Reviews</span>
                  </div>
                )}
              </div>

              {/* Price Block */}
              <div className="bg-gray-50 p-3 xs:p-4 rounded-xl xs:rounded-2xl border border-gray-100 mb-3">
                <div className="flex items-baseline gap-2 xs:gap-3">
                  <span className="text-2xl xs:text-3xl font-bold text-gray-900">
                    ₹{typeof displayedPrice === 'object' ? (displayedPrice.value || JSON.stringify(displayedPrice)) : displayedPrice.toLocaleString()}
                  </span>
                  {/* Logic for showing old price */}
                  {displayedOldPrice && parseFloat(displayedOldPrice) > parseFloat(displayedPrice) && (
                    <span className="text-base xs:text-lg text-gray-500 line-through">
                      ₹{typeof displayedOldPrice === 'object' ? (displayedOldPrice.value || JSON.stringify(displayedOldPrice)) : parseFloat(displayedOldPrice).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">Inclusive of all taxes</p>

                {/* Stock Status */}
                <div className="mt-2 flex items-center gap-2">
                  {isOutOfStock ? (
                    <div className="flex items-center text-red-600 font-bold text-sm bg-red-50 px-4 py-2 rounded-full border border-red-100 animate-pulse">
                      <AlertCircle className="w-5 h-5 mr-2" />
                      Currently Unavailable
                    </div>
                  ) : (
                    <div className="flex items-center text-green-700 font-medium text-sm bg-green-50 px-3 py-1 rounded-full">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      In Stock <span className="ml-1 font-semibold">({inventory.availableQuantity || 0} available)</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Variants Selector */}
              {variantsByType.length > 0 && (
                <div className="mb-4 space-y-4">
                  {variantsByType.map(([type, items]) => (
                    <div key={type}>
                      <label className="block text-sm font-medium text-gray-700 mb-2 ml-1">{type}</label>
                      <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
                        {items.map(({ v, i }) => (
                          <button
                            key={i}
                            onClick={() => {
                              const targetId = v?.productId || v?.id || v?.targetProductId;
                              // basic check if same product
                              const isCurrent = String(targetId) === String(product?.raw?.identifiers?.productId || product?.id);
                              if (!isCurrent && typeof onOpenByProductId === 'function' && targetId) {
                                onOpenByProductId(String(targetId));
                              } else {
                                setSelectedVariantIndex(i);
                                setSelectedImage(0);
                              }
                            }}
                            className={`group relative flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-xl border text-sm transition-all text-center min-h-[3.5rem] sm:min-h-[4rem]
                              ${selectedVariantIndex === i
                                ? 'border-primary-600 bg-primary-50 text-primary-700 font-semibold ring-1 ring-primary-600 shadow-sm'
                                : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50 text-gray-600 hover:text-gray-900 hover:shadow-sm'}
                              ${v._status && v._status !== 'active' ? 'opacity-75 bg-gray-50 border-dashed' : ''}
                            `}
                          >
                            <span className="w-full flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 leading-tight">
                              <span className="truncate max-w-full px-1">{v.name}</span>
                              {v._status && v._status !== 'active' && (
                                <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] uppercase font-bold text-red-600 bg-red-100 rounded border border-red-200 tracking-wider">
                                  {
                                    isAdmin
                                      ? (v._status === 'discontinued' ? 'Disc.' : v._status)
                                      : 'Unavailable'
                                  }
                                </span>
                              )}
                            </span>
                            {v.price && (
                              <span className="text-xs mt-1 font-medium opacity-80 group-hover:opacity-100">
                                ₹{typeof v.price === 'object' ? (v.price.value || JSON.stringify(v.price)) : v.price}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex items-center border border-gray-300 rounded-xl bg-white w-full sm:w-auto">
                  <button
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="p-3 hover:bg-gray-50 text-gray-600 disabled:opacity-50 transition-colors rounded-l-xl"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    readOnly
                    className="w-12 text-center font-semibold text-gray-900 focus:outline-none"
                  />
                  <button
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={isOutOfStock}
                    className="p-3 hover:bg-gray-50 text-gray-600 disabled:opacity-50 transition-colors rounded-r-xl"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <motion.button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-8 rounded-xl font-bold text-lg shadow-lg transition-all transform
                       ${isOutOfStock
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200 hover:bg-gray-200 group'
                      : 'bg-primary-600 hover:bg-primary-700 text-white hover:shadow-xl hover:-translate-y-0.5'}`}
                >
                  <ShoppingCart className={`w-5 h-5 ${isOutOfStock ? 'opacity-50' : ''}`} />
                  {isOutOfStock ? (
                    <span className="group-hover:animate-shake inline-block" style={{ animationDuration: '0.4s' }}>Out of Stock</span>
                  ) : (
                    "Add to Cart"
                  )}
                </motion.button>
              </div>

              {/* Quick Feature Highlights (Desktop) */}
              <div className="hidden lg:grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-900">Fast Shipping</p>
                    <p className="text-xs text-gray-500">Dispatch within 24 hours</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-50 rounded-lg text-green-600">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-900">Genuine Product</p>
                    <p className="text-xs text-gray-500">100% Authentic & Verified</p>
                  </div>
                </div>
              </div>

              {/* Bulk Quantity Offers - Updated */}
              {(() => {
                const rawBulkOffers = inventory.bulkQuantityTiers || pricing.bulkOffers || [];
                // Get available quantity safely
                const availableQty = inventory.availableQuantity || 0;

                // Filter: Active AND Min Quantity <= Available Quantity
                const bulkOffers = rawBulkOffers.filter(o => {
                  const min = o.min || o.minQuantity || 0;
                  return o.isActive !== false && min <= availableQty;
                });
                if (bulkOffers.length === 0) return null;
                return (
                  <div className="mt-6 p-4 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl border border-indigo-100/50 animate-fade-in">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                        <div className="relative">
                          <ShoppingCart className="w-5 h-5 absolute opacity-30 translate-x-1" />
                          <ShoppingCart className="w-5 h-5 relative z-10 -translate-x-1" />
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-indigo-900 text-sm">Bulk Quantity Offers</h4>
                        <p className="text-xs text-indigo-600">Buy more, save more!</p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {bulkOffers.map((offer, idx) => {
                        const min = offer.min || offer.minQuantity;
                        const max = offer.max || offer.maxQuantity;
                        const pct = offer.percentage || offer.discountPercentage;
                        return (
                          <div key={idx} className="flex items-center justify-between p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-indigo-100 hover:border-indigo-300 hover:shadow-md transition-all duration-300 group cursor-default">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs border border-indigo-100">
                                {min}+
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-gray-700">Buy {max ? `${min}-${max}` : `${min}+`} units</p>
                                <p className="text-[10px] text-gray-500">Save {pct}% off</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="block text-sm font-bold text-indigo-600">
                                {pct}% OFF
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        </motion.div>

        {/* Detailed Info Sections */}
        <div className="mt-4 sm:mt-12" >
          {/* Description Section Moved to Top */}


          <div className="py-2">
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-primary-100 rounded-lg text-primary-700">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">Technical Specifications</h3>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden ring-1 ring-black/5">
                {groupedSpecKeys.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {/* Attributes Section */}

                    {groupedSpecKeys.sort((a, b) => (a === 'General' ? -1 : b === 'General' ? 1 : 0)).map((group) => (
                      <div key={group}>
                        {group !== 'General' && (
                          <div className="bg-gray-50/50 px-4 py-2 border-y border-gray-100 first:border-t-0">
                            <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">{group}</span>
                          </div>
                        )}
                        <div className="divide-y divide-gray-100">
                          {groupedSpecs[group].map((item, idx) => (
                            <div key={idx} className="flex flex-col sm:grid sm:grid-cols-3 gap-1 sm:gap-4 p-4 sm:p-5 hover:bg-gray-50/80 transition-colors">
                              <div className="text-xs sm:text-sm font-medium text-gray-500 capitalize flex items-center sm:col-span-1">
                                {item.name}
                              </div>
                              <div className="text-sm sm:text-base font-semibold text-gray-900 break-words sm:col-span-2">
                                {(() => {
                                  let content = "";
                                  const { value, unit, type } = item;

                                  // Custom handling for Certification
                                  if (type === 'attribute' && item.name.toLowerCase() === 'certification') {
                                    let certs = [];

                                    if (Array.isArray(value)) {
                                      // Handle Legacy Array format (strings like "BIS': 'https://...")
                                      certs = value.map(v => {
                                        // Case 0: Already in correct object format { name, link }
                                        if (typeof v === 'object' && v !== null) {
                                          return { name: v.name || "", link: v.link || "" };
                                        }

                                        // Case 1: Malformed string "BIS': 'url"
                                        if (typeof v === 'string' && v.includes("': '")) {
                                          const parts = v.split("': '");
                                          if (parts.length >= 2) {
                                            const name = parts[0].replace(/^['"]/, '');
                                            const link = parts[1].replace(/['"]$/, '');
                                            return { name, link };
                                          }
                                        }
                                        // Case 2: Standard string
                                        return { name: v, link: null };
                                      });
                                    } else if (value && typeof value === 'object') {
                                      // Handle New Object Format
                                      certs = Object.entries(value).map(([certName, certLink]) => ({
                                        name: certName,
                                        link: certLink
                                      }));
                                    }

                                    if (certs.length > 0) {
                                      return (
                                        <div className="w-full flex flex-wrap gap-2">
                                          {certs.map(({ name, link }, i) => (
                                            <div key={i} className="flex items-center gap-2 mr-4 mb-2">
                                              {/* Show certification name */}
                                              {name && isNaN(Number(name)) && (
                                                <span className="font-medium text-gray-900 text-sm whitespace-nowrap">
                                                  {name}:
                                                </span>
                                              )}

                                              {link && typeof link === 'string' && (link.startsWith('http') || link.startsWith('/')) ? (
                                                <button
                                                  onClick={() => window.open(link, '_blank')}
                                                  className="shrink-0 inline-flex items-center px-2.5 py-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded transition-colors whitespace-nowrap border border-red-200"
                                                >
                                                  <FileText className="w-3.5 h-3.5 mr-1" />
                                                  Show PDF
                                                </button>
                                              ) : (
                                                <span className="text-sm text-gray-500">{link}</span>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      );
                                    }
                                  }

                                  // Resolve Content String
                                  if (type === 'attribute') {
                                    if (Array.isArray(value)) content = value.join(", ");
                                    else if (value && typeof value === 'object') {
                                      if (value.value !== undefined) content = `${value.value} ${value.unit || ''}`;
                                      else content = JSON.stringify(value);
                                    } else content = value;
                                  } else if (type === 'spec') {
                                    if (value && typeof value === 'object') {
                                      content = `${value.value || ''} ${value.unit || unit || ''}`;
                                    } else {
                                      content = `${value} ${unit || ''}`;
                                    }
                                  } else if (type === 'weight') {
                                    if (value && typeof value === 'object') {
                                      content = `${value.value !== undefined ? value.value : ''} ${value.unit || ''}`;
                                    } else {
                                      content = `${value} ${value?.unit || ''}`;
                                    }
                                  } else if (type === 'dimensions') {
                                    if (typeof value === 'string') content = value;
                                    else if (value.value) content = `${value.value} ${value.unit || ''}`;
                                    else if (value.length && value.width && value.height) {
                                      content = `${value.length} x ${value.width} x ${value.height} ${value.unit || ''}`;
                                    } else content = JSON.stringify(value);
                                  }

                                  // Check for Links/Documents
                                  if (typeof content === 'string' && (content.includes('drive.google.com') || content.includes('cloudinary.com') || content.trim().endsWith('.pdf'))) {
                                    return (
                                      <button
                                        onClick={() => window.open(content, '_blank')}
                                        className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                                      >
                                        <FileText className="w-4 h-4 mr-1.5" />
                                        Show PDF
                                      </button>
                                    );
                                  }
                                  return content;
                                })()}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500 bg-gray-50/50">
                    <FileText className="w-12 h-12 text-gray-300 mb-3" />
                    <p className="font-medium">No detailed specifications available for this product.</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <motion.div
          className="mt-12 sm:mt-16 border-t border-gray-200 pt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900">Customer Reviews</h3>
          </div>

          <ReviewList
            productId={product["product-id"] || product.id || product._id}
            refreshTrigger={refreshReviews}
          />
        </motion.div>

        <ReviewFormModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          onSubmit={handleReviewSubmit}
          productId={product["product-id"] || product.id || product._id}
          productTitle={displayedTitle}
          initialData={{ name: currentUser?.name || '', email: currentUser?.email || '' }}
        />

        {/* Suggested Products Section */}
        {suggestedProducts.length > 0 && (
          <motion.div
            className="mt-12 sm:mt-16 border-t border-gray-200 pt-12 relative"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6 px-1">You Might Also Like</h3>

            <div className="relative group/slider">
              {/* Left Arrow */}
              <button
                onClick={scrollLeft}
                disabled={!canScrollLeft}
                className={`absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/90 backdrop-blur-sm shadow-xl rounded-full p-3 transition-all duration-300 border border-gray-100 group/btn -ml-2 sm:-ml-4
                   ${canScrollLeft
                    ? 'opacity-100 hover:scale-110 hover:bg-white cursor-pointer'
                    : 'opacity-0 cursor-default pointer-events-none'
                  } hidden sm:block`}
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700 group-hover/btn:-translate-x-0.5 transition-transform" />
              </button>

              {/* Right Arrow */}
              <button
                onClick={scrollRight}
                disabled={!canScrollRight}
                className={`absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/90 backdrop-blur-sm shadow-xl rounded-full p-3 transition-all duration-300 border border-gray-100 group/btn -mr-2 sm:-mr-4
                   ${canScrollRight
                    ? 'opacity-100 hover:scale-110 hover:bg-white cursor-pointer'
                    : 'opacity-0 cursor-default pointer-events-none'
                  } hidden sm:block`}
                aria-label="Scroll right"
              >
                <ChevronRight className="w-5 h-5 text-gray-700 group-hover/btn:translate-x-0.5 transition-transform" />
              </button>

              <div
                ref={suggestedSliderRef}
                className="flex overflow-x-auto gap-3 sm:gap-4 pb-6 hide-scrollbar snap-x snap-mandatory -mx-2.5 px-2.5 min-[375px]:-mx-4 min-[375px]:px-4 sm:mx-0 sm:px-0 scroll-smooth"
              >
                {suggestedProducts.map((prod, idx) => (
                  <div
                    key={prod["product-id"] || prod.id || prod._id || `sugg-${idx}`}
                    className="shrink-0 snap-center h-auto w-[220px] min-[375px]:w-[240px] md:w-[260px]"
                  >
                    <ProductCard
                      product={prod}
                      onAddToCart={onAddToCart}
                      onAddToWishlist={onAddToWishlist}
                      isFavorite={favorites.some(fav =>
                        (fav["product-id"] === (prod["product-id"] || prod.id)) ||
                        (fav["product-title"] === prod["product-title"])
                      )}
                      onOpenDetails={(p) => {
                        const targetId = p["product-id"] || p.id || p._id;
                        if (onOpenByProductId) {
                          onOpenByProductId(String(targetId));
                        } else {
                          window.location.hash = `#product/${targetId}`;
                        }
                      }}
                    />
                  </div>
                ))}
              </div>

            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default ProductDetailsPage;