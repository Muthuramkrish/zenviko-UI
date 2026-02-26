import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ShoppingCart,
  Search,
  User,
  Heart,
  Menu,
  X,
  Home,
  Info,
  Phone,
  Building,
} from "lucide-react";
import vLogo from "../assets/v1.png";
import NotificationButton from "./NotificationButton";
import { getAddresses } from "../api/user";
import { searchProducts } from "../api/product";
import SearchDropdown from "./SearchDropdown";
import { isAdminUser, getAvailableAdminPages, hasPermission } from '../utils/permissions';
import { fuzzySearchProducts, getSearchSuggestions } from "../utils/fuzzySearch";

const Header = ({
  cartItemCount,
  favoritesCount,
  onCartClick,
  onSearchChange,
  searchQuery,
  onLogoClick,
  onLoginClick,
  onLogout,
  onFavoritesClick,
  onOrdersClick,
  onBulkOrdersClick,
  onAddressesClick,
  onCompanyDetailsClick,
  isLoggedIn,
  currentUser,
  onHomeClick,
  onBulkOrderClick,
  onAboutClick,
  onContactClick,
  onNavigateTaxonomy,
  menuTree,
  onSearchSubmit,
  allProducts = [],
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLeftMenuOpen, setIsLeftMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [expandedSubcategory, setExpandedSubcategory] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeSubcategory, setActiveSubcategory] = useState(null);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMobileProfileMenuOpen, setIsMobileProfileMenuOpen] = useState(false);
  const [hasCompanyDetails, setHasCompanyDetails] = useState(false);

  // Search State
  const [searchResults, setSearchResults] = useState([]);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [searchCategoryCounts, setSearchCategoryCounts] = useState({});
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  // Tracks whether the current search was triggered by the user typing (not by a page-load re-render)
  const isUserInitiatedSearch = useRef(false);

  // Debounced Search Effect
  useEffect(() => {
    const handler = setTimeout(async () => {
      if (searchQuery && searchQuery.trim().length > 1) {
        setIsSearching(true);
        try {
          // Use the searchProducts API we added
          let { products, suggestions, categoryCounts } = await searchProducts(searchQuery);

          // Fallback to Fuzzy Search if backend returns no products (handling typos)
          if ((!products || products.length === 0) && allProducts && allProducts.length > 0) {
            console.log("Backend search empty, attempting fuzzy search...");
            // Use fuzzy search on all products
            const fuzzyResults = fuzzySearchProducts(allProducts, searchQuery);
            products = fuzzyResults.map(p => p.raw || p);

            // If fuzzy search found something, generate suggestions
            if (products.length > 0) {
              const fuzzySuggestions = getSearchSuggestions(allProducts, searchQuery);
              // Combine with any existing suggestions or replace
              suggestions = [...(suggestions || []), ...fuzzySuggestions];
            }
          }

          setSearchResults(products || []);

          // Filter suggestions to only those that match a collection/taxonomy or brand/type
          const validSuggestions = [];
          const seenTerms = new Set();

          const allSuggestions = Array.isArray(suggestions) ? suggestions : [];

          allSuggestions.forEach(term => {
            const lowerTerm = typeof term === 'string' ? term.toLowerCase().trim() : '';
            if (lowerTerm.length < 2) return;
            // Prevent duplicates
            if (seenTerms.has(lowerTerm)) return;

            // Strict Check: Suggestion must match an attribute of an ACTUAL product in the results.
            const matchedProduct = (products || []).find(p => {
              const b = p.anchor?.brand?.toLowerCase();
              const pt = (p.anchor?.productType || p.raw?.anchor?.productType)?.toLowerCase();
              const cat = (p.anchor?.category || p.raw?.anchor?.category)?.toLowerCase();
              const sub = (p.anchor?.subcategory || p.raw?.anchor?.subcategory)?.toLowerCase();

              // Check Brand
              if (b && (b.includes(lowerTerm) || lowerTerm.includes(b))) return true;
              // Check Product Type
              if (pt && (pt.includes(lowerTerm) || lowerTerm.includes(pt))) return true;
              // Check Category/Subcategory
              if (cat && (cat.includes(lowerTerm) || lowerTerm.includes(cat))) return true;
              if (sub && (sub.includes(lowerTerm) || lowerTerm.includes(sub))) return true;

              return false;
            });

            if (matchedProduct) {
              seenTerms.add(lowerTerm);
              validSuggestions.push({
                term: term,
                collection: matchedProduct.anchor?.subcategory || matchedProduct.anchor?.category
              });
            }
          });

          setSearchSuggestions(validSuggestions);
          setSearchCategoryCounts(categoryCounts || {});
          // Only show dropdown if the user actively typed (not a page-load re-render of a persisted query)
          if (isUserInitiatedSearch.current) {
            setShowSearchDropdown(true);
            isUserInitiatedSearch.current = false;
          }
        } catch (error) {
          console.error("Search failed", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
        setSearchSuggestions([]);
        setShowSearchDropdown(false);
      }
    }, 150);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Derived Categories from Results
  const matchedCategories = React.useMemo(() => {
    if (!searchResults.length) return [];
    const cats = new Set();
    searchResults.forEach(p => {
      if (p.anchor?.category) cats.add(p.anchor.category);
    });
    return Array.from(cats).slice(0, 4).map(c => ({ name: c }));
  }, [searchResults]);

  // Derived Brands from Results
  const matchedBrands = React.useMemo(() => {
    if (!searchResults.length) return [];

    // Count occurrences of brand for the current search results
    const brandCounts = {};
    searchResults.forEach(p => {
      const brand = p.anchor?.brand;
      if (brand) {
        brandCounts[brand] = (brandCounts[brand] || 0) + 1;
      }
    });

    return Object.entries(brandCounts)
      .sort((a, b) => b[1] - a[1]) // Sort by count desc
      .map(([name, count]) => ({ name, count }));
  }, [searchResults]);

  // Derived Product Types from Results
  const matchedProductTypes = React.useMemo(() => {
    if (!searchResults.length) return [];
    const typeCounts = {};
    searchResults.forEach(p => {
      // Check both flat 'anchor' and nested 'raw.anchor' for productType
      const pType = p.anchor?.productType || p.raw?.anchor?.productType;
      if (pType) {
        typeCounts[pType] = (typeCounts[pType] || 0) + 1;
      }
    });
    return Object.entries(typeCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }, [searchResults]);

  // Derived Colors
  const matchedColors = React.useMemo(() => {
    if (!searchResults.length) return [];
    const counts = {};
    searchResults.forEach(p => {
      // Check attributes or specifications
      const variants = p.classification?.variants || p.raw?.classification?.variants || [];
      variants.forEach(v => {
        if (v.attributes?.color) counts[v.attributes.color] = (counts[v.attributes.color] || 0) + 1;
      });
      // Also check specs
      const specs = p.characteristics?.specifications || p.raw?.characteristics?.specifications || [];
      const cSpec = specs.find(s => s.name?.toLowerCase().includes('color'));
      if (cSpec && cSpec.value) counts[cSpec.value] = (counts[cSpec.value] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  }, [searchResults]);

  // Derived Materials
  const matchedMaterials = React.useMemo(() => {
    if (!searchResults.length) return [];
    const counts = {};
    searchResults.forEach(p => {
      const specs = p.characteristics?.specifications || p.raw?.characteristics?.specifications || [];
      const mSpec = specs.find(s => s.name?.toLowerCase().includes('material'));
      if (mSpec && mSpec.value) counts[mSpec.value] = (counts[mSpec.value] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  }, [searchResults]);

  // Global Smart Search Handler
  // Mirrors the logic in handleCategoryClick but for raw search queries
  // Global Smart Search Handler
  // Mirrors the logic in handleCategoryClick but for raw search queries
  const handleGlobalSearch = (query) => {
    if (!query || !query.trim()) return false;
    const term = query.trim();

    // Helper for bidirectional fuzzy match (same as in handleCategoryClick)
    const isMatch = (itemName, query) => {
      if (!itemName || !query) return false;
      const n = itemName.toLowerCase();
      const q = query.toLowerCase();

      // Direct match
      if (n.includes(q) || q.includes(n)) return true;

      // Plural/Singular match (simple removal of 's')
      const nSing = n.replace(/s$/, '');
      const qSing = q.replace(/s$/, '');
      return nSing.includes(qSing) || qSing.includes(nSing);
    };

    // Helper for strict taxon matching (ignoring pluralization)
    const isExactTaxonMatch = (t, n) => {
      const getVariants = (s) => {
        const base = s.toLowerCase().trim();
        return [base, base.replace(/s$/, ''), base.replace(/es$/, '')];
      };
      const tVars = getVariants(t);
      const nVars = getVariants(n);
      return tVars.some(v => nVars.includes(v));
    };

    // Helper: Only apply filter if the search term explicitly contains the filter name
    const containsFilter = (t, fName) => {
      if (!t || !fName) return false;
      return t.toLowerCase().includes(fName.toLowerCase());
    };

    if (menuTree) {
      // 1. Check Subcategories & Sub-Subcategories (Prioritize specific collections)
      for (const cat of menuTree) {
        if (cat.children) {
          const sub = cat.children.find(s => isMatch(s.name, term));
          if (sub) {
            // Data-Aware Verification: Ensure we actually have products for this subcategory
            // prevents navigating to "ghost" categories that match the term but have 0 results
            const hasRelevantProducts = searchResults.some(p => {
              const pSub = p.anchor?.subcategory || p.raw?.anchor?.subcategory;
              return pSub && isMatch(pSub, sub.name);
            });
            if (!hasRelevantProducts) continue;

            // Enhanced Logic: Check for additional filters within the search query
            let url = `subcategory/${encodeURIComponent(slugify(sub.name))}`;
            let hasFilter = false;

            // Product Type, Color, Material filters removed per user request to only apply subcategory on match.
            /*
            // 1. Product Type
            if (matchedProductTypes.length > 0) {
              const typeMatch = matchedProductTypes.find(t => isMatch(term, t.name));
              // Prevent applying Product Type filter if it's identical to the Subcategory name
              if (typeMatch && !isExactTaxonMatch(sub.name, typeMatch.name)) {
                url += `/filter/product-type/${encodeURIComponent(typeMatch.name)}`;
                hasFilter = true;
              }
            }

            // 2. Color
            if (matchedColors.length > 0) {
              const colorMatch = matchedColors.find(c => containsFilter(term, c.name));
              if (colorMatch) {
                url += `/filter/color/${encodeURIComponent(colorMatch.name)}`;
                hasFilter = true;
              }
            }

            // 3. Material
            if (matchedMaterials.length > 0) {
              const matMatch = matchedMaterials.find(m => containsFilter(term, m.name));
              if (matMatch) {
                url += `/filter/material/${encodeURIComponent(matMatch.name)}`;
                hasFilter = true;
              }
            }
            */

            // 4. Sub-Subcategory (Check if query matches a sub-subcategory of this subcategory)
            // Use isMatch + Guard to allow "HDMI" to find "HDMI Cable", but prevent "Switch" from finding "Modular Switches"
            if (sub.children && !isExactTaxonMatch(term, sub.name)) {
              const subSubMatch = sub.children.find(ss => isMatch(term, ss.name));
              if (subSubMatch) {
                // Navigate to sub-subcategory as a FILTER on the subcategory page
                const safeSub = slugify(sub.name);
                const safeSubSub = subSubMatch.name;

                window.location.hash = `subcategory/${encodeURIComponent(safeSub)}/filter/sub-subcategory/${encodeURIComponent(safeSubSub)}`;
                setIsMobileSearchOpen(false);
                return true;
              }
            }

            if (hasFilter) {
              window.location.hash = url;
              setIsMobileSearchOpen(false);
              return true;
            }

            onNavigateTaxonomy && onNavigateTaxonomy("subcategory", sub.name);
            return true;
          }

          // Check sub-subcategories (Fallback if no direct subcategory match)
          for (const s of cat.children) {
            if (s.children) {
              const subSub = s.children.find(ss => isMatch(ss.name, term));
              if (subSub) {
                // Check data availability for sub-subcategory fallback
                // We are navigating to parent Subcategory (s.name) with filter (subSub.name)
                const hasParentProducts = searchResults.some(p => {
                  const pSub = p.anchor?.subcategory || p.raw?.anchor?.subcategory;
                  return pSub && isMatch(pSub, s.name);
                });
                if (!hasParentProducts) continue;

                // Navigate to sub-subcategory PARENT only (User request: do not apply sub-sub filter)
                // const safeSub = slugify(s.name);
                // const safeSubSub = subSub.name;
                // window.location.hash = `subcategory/${encodeURIComponent(safeSub)}/filter/sub-subcategory/${encodeURIComponent(safeSubSub)}`;

                setIsMobileSearchOpen(false);
                onNavigateTaxonomy && onNavigateTaxonomy("subcategory", s.name);
                return true;
              }
            }
          }
        }
      }

      // 2. Check Main Categories (Fallback if no subcategory matched)
      // We check this AFTER subcategories to allow specific terms like "Lighting" (if it exists as a subcategory)
      // to take precedence over the Main Category "Lighting" if they differ or if user intent is specific.
      const mainCat = menuTree.find(c => isMatch(c.name, term));
      if (mainCat) {
        // Data-Aware Verification for Main Category
        const hasMainProducts = searchResults.some(p => {
          const pCat = p.anchor?.category || p.raw?.anchor?.category;
          return pCat && isMatch(pCat, mainCat.name);
        });

        if (hasMainProducts) {
          onNavigateTaxonomy && onNavigateTaxonomy("category", mainCat.name);
          return true;
        }
      }
    }

    // 3. Check Product Types (New: Prioritize over brands or handling concurrent with brands)
    // If the term matches a "Product Type" found in results, filter by that type in the corresponding category.
    const matchedType = matchedProductTypes.find(t => isMatch(t.name, term));
    if (matchedType) {
      // Find a representative product to get the category
      const repProduct = searchResults.find(p => {
        const pType = p.anchor?.productType || p.raw?.anchor?.productType;
        return isMatch(pType, term);
      });

      if (repProduct) {
        const cat = repProduct.anchor?.category || repProduct.raw?.anchor?.category || repProduct.category;
        if (cat) {
          // Navigate to: category/CAT/filter/product-type/TYPE
          const safeCat = slugify(cat);
          const safeType = matchedType.name;
          window.location.hash = `category/${encodeURIComponent(safeCat)}/filter/product-type/${encodeURIComponent(safeType)}`;
          return true;
        }
      }
    }

    // 4. Check Brands (Fallback using search results context)
    if (searchResults && searchResults.length > 0) {
      const brandMatchProduct = searchResults.find(p => {
        const pBrand = p.anchor?.brand;
        return pBrand && isMatch(pBrand, term);
      });

      if (brandMatchProduct) {
        const brandName = brandMatchProduct.anchor.brand;
        const catName = brandMatchProduct.anchor.category;
        if (catName && brandName) {
          window.location.hash = `category/${encodeURIComponent(slugify(catName))}/filter/brand/${encodeURIComponent(brandName)}`;
          return true;
        }
      }
    }

    return false;
  };

  const handleProductClick = (product) => {
    setShowSearchDropdown(false);
    // Determine the product ID
    const productId = product.identifiers?.productId ||
      product.raw?.identifiers?.productId ||
      product.id ||
      product._id ||
      '';

    // Determine the product title for slug
    const title = product.characteristics?.title ||
      product.raw?.characteristics?.title ||
      product['product-title'] ||
      product.title ||
      '';

    // Determine the product Slug
    const productSlug = product.identifiers?.slug ||
      product.raw?.identifiers?.slug ||
      slugify(title);

    // Determine the category
    const cat = product.anchor?.category ||
      product.raw?.anchor?.category ||
      product.category ||
      'general';

    const productCategory = slugify(cat);
    // Navigate to product page (hash or router)
    window.location.hash = `product/${productCategory}/${productId}/${productSlug}`;
    setIsMobileSearchOpen(false); // Close mobile search if open
  };

  const handleCategoryClick = (category) => {
    setShowSearchDropdown(false);

    // Smart Navigation: Check if the search term matches a subcategory or sub-subcategory
    if (category.term && menuTree) {
      const searchTerm = category.term.toLowerCase();
      const categoryName = category.name.toLowerCase();

      // Helper for bidirectional fuzzy match
      const isMatch = (itemName, query) => {
        if (!itemName || !query) return false;
        const n = itemName.toLowerCase();
        const q = query.toLowerCase();

        // Direct match
        if (n.includes(q) || q.includes(n)) return true;

        // Plural/Singular match (simple removal of 's')
        const nSing = n.replace(/s$/, '');
        const qSing = q.replace(/s$/, '');
        return nSing.includes(qSing) || qSing.includes(nSing);
      };

      // Helper for strict taxon matching (ignoring pluralization)
      const isExactTaxonMatch = (t, n) => {
        const getVariants = (s) => {
          const base = s.toLowerCase().trim();
          return [base, base.replace(/s$/, ''), base.replace(/es$/, '')];
        };
        const tVars = getVariants(t);
        const nVars = getVariants(n);
        return tVars.some(v => nVars.includes(v));
      };

      // 1. Find Target Main Category (Handle potential mismatches e.g. "Cable" vs "Cables")
      let targetCategory = menuTree.find(c => c.name.toLowerCase() === categoryName);
      if (!targetCategory) {
        targetCategory = menuTree.find(c => isMatch(c.name, categoryName));
      }

      if (targetCategory) {
        // Optimization: If the search term explicitly matches the Main Category, stop here.
        // Don't drill down for sub-sub matches (e.g. "Lighting" shouldn't find "LED Lighting")
        if (isExactTaxonMatch(searchTerm, targetCategory.name)) {
          onNavigateTaxonomy && onNavigateTaxonomy("category", targetCategory.name);
          setIsMobileSearchOpen(false);
          return;
        }

        if (targetCategory.children) {
          // 2. Check direct subcategories with fuzzy match
          let matchedSub = targetCategory.children.find(sub => isMatch(sub.name, searchTerm));

          if (matchedSub) {
            // Enhanced Logic: Check for additional filters within the search query
            let url = `subcategory/${encodeURIComponent(slugify(matchedSub.name))}`;
            let hasFilter = false;

            // Product Type, Color, Material filters removed per user request to only apply subcategory on match.
            /*
            // 1. Product Type
            if (matchedProductTypes.length > 0) {
              const typeMatch = matchedProductTypes.find(t => isMatch(searchTerm, t.name));
              // Prevent applying Product Type filter if it's identical to the Subcategory name
              if (typeMatch && !isExactTaxonMatch(matchedSub.name, typeMatch.name)) {
                url += `/filter/product-type/${encodeURIComponent(typeMatch.name)}`;
                hasFilter = true;
              }
            }

            // 2. Color
            if (matchedColors.length > 0) {
              const colorMatch = matchedColors.find(c => containsFilter(searchTerm, c.name));
              if (colorMatch) {
                url += `/filter/color/${encodeURIComponent(colorMatch.name)}`;
                hasFilter = true;
              }
            }

            // 3. Material
            if (matchedMaterials.length > 0) {
              const matMatch = matchedMaterials.find(m => containsFilter(searchTerm, m.name));
              if (matMatch) {
                url += `/filter/material/${encodeURIComponent(matMatch.name)}`;
                hasFilter = true;
              }
            }
            */

            // 4. Sub-Subcategory logic removed per request to prevent unwanted narrowing.
            // If a Subcat is matched, we land there. We don't drilldown further automatically here.
            /*
            if (matchedSub.children &&
              !isExactTaxonMatch(searchTerm, matchedSub.name) &&
              !matchedSub.name.toLowerCase().includes(searchTerm)
            ) {
              // Changed to isExactTaxonMatch to prevent aggressive filtering (e.g. "Cable" matching "Coaxial Cable")
              const subSubMatch = matchedSub.children.find(ss => isExactTaxonMatch(searchTerm, ss.name));
              if (subSubMatch) {
                url += `/filter/sub-subcategory/${encodeURIComponent(subSubMatch.name)}`;
                hasFilter = true;
              }
            }
            */

            if (hasFilter) {
              window.location.hash = url;
              setIsMobileSearchOpen(false);
              return;
            }

            onNavigateTaxonomy && onNavigateTaxonomy("subcategory", matchedSub.name);
            setIsMobileSearchOpen(false);
            return;
          }

          for (const sub of targetCategory.children) {
            if (sub.children) {
              const matchedSubSub = sub.children.find(ss => isExactTaxonMatch(searchTerm, ss.name));

              if (matchedSubSub) {
                // Navigate to sub-subcategory PARENT only (User request: do not apply sub-sub filter)
                onNavigateTaxonomy && onNavigateTaxonomy("subcategory", sub.name);
                setIsMobileSearchOpen(false);
                return;
              }
            }
          }

          // 4. Check Brands (Fallback if not in taxonomy)
          // If the searchTerm matches a brand in our matchedBrands list, use that.
          // OR look through search results to see if the search term matches a brand in this category.

          // Strategy A: Check matchedBrands (high confidence)
          const knownBrand = matchedBrands.find(b => isMatch(b.name, searchTerm));

          let targetBrandName = knownBrand ? knownBrand.name : null;

          // Strategy B: Check specific products in search results logic (fallback)
          if (!targetBrandName && searchResults && searchResults.length > 0) {
            const brandMatchProduct = searchResults.find(p => {
              // Ensure product belongs to the target category (fuzzy check)
              const pCat = p.raw?.anchor?.category || p.category;
              if (!pCat || !isMatch(pCat, targetCategory.name)) return false;

              // Check brand
              const pBrand = p.raw?.anchor?.brand;
              return pBrand && isMatch(pBrand, searchTerm);
            });
            if (brandMatchProduct) {
              targetBrandName = brandMatchProduct.raw?.anchor?.brand;
            }
          }

          // Strategy C: Blind trust (if it looks like a brand and user clicked "In Category")
          // If we still haven't valid match but the user explicitly clicked a suggestion like "Havells in Electrical",
          // and we know it's not a subcategory, let's assume it IS a brand filter user wants.
          // We can check if the term is NOT a common stop word or too short.
          if (!targetBrandName && category.term && category.term.length > 2) {
            // We use the term exactly as presented or Capitalized
            // But usually it's better to have the canonical brand name. 
            // If we can't find it, we use the term as is (Title Case).
            targetBrandName = category.term;
          }

          if (targetBrandName) {
            const safeCat = slugify(targetCategory.name);
            const safeBrand = targetBrandName;

            window.location.hash = `category/${encodeURIComponent(safeCat)}/filter/brand/${encodeURIComponent(safeBrand)}`;
            setIsMobileSearchOpen(false);
            return;
          }
        }
      }

      // Default: Navigate to category
      onNavigateTaxonomy && onNavigateTaxonomy("category", category.name);
      setIsMobileSearchOpen(false);
    };
  };

  const handleBrandClick = (brand) => {
    setShowSearchDropdown(false);

    // Navigate to: Category > Filter > Brand
    // We try to find the most relevant category for this brand from search results
    const representativeProduct = searchResults.find(p => p.anchor?.brand === brand.name);

    if (representativeProduct && representativeProduct.anchor?.category) {
      const cat = representativeProduct.anchor.category;
      // Construct hash manually: #category/CAT/filter/brand/BRAND
      window.location.hash = `category/${encodeURIComponent(slugify(cat))}/filter/brand/${encodeURIComponent(brand.name)}`;
    } else {
      // Fallback: Search for the brand name
      onSearchChange(brand.name);
      if (onSearchSubmit) onSearchSubmit(brand.name);
    }
    setIsMobileSearchOpen(false);
  };


  // Local helper to build URL-safe anchors
  // Dynamic Role Support: Treat any non-customer as an admin
  const isAdmin = currentUser && currentUser.role !== 'customer';

  useEffect(() => {
    const checkCompanyDetails = async () => {
      if (currentUser && !isAdmin) {
        try {
          const data = await getAddresses();
          const hasDetails = (data.addresses || []).some(addr =>
            (addr.companyName && addr.gstNumber) || addr.label === 'company'
          );
          setHasCompanyDetails(hasDetails);
        } catch (err) {
          console.error("Failed to check company details", err);
        }
      } else {
        setHasCompanyDetails(false);
      }
    };
    checkCompanyDetails();
  }, [currentUser, isAdmin]);

  const slugify = (text) => {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    onSearchChange(query);
  };

  // Close all menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isUserMenuOpen && !event.target.closest(".user-menu")) {
        setIsUserMenuOpen(false);
      }
      if (isMobileProfileMenuOpen && !event.target.closest(".mobile-profile-menu")) {
        setIsMobileProfileMenuOpen(false);
      }
      if (
        isLeftMenuOpen &&
        !event.target.closest(".left-menu") &&
        !event.target.closest(".left-menu-toggle")
      ) {
        setIsLeftMenuOpen(false);
      }
      if (
        isMobileMenuOpen &&
        !event.target.closest(".mobile-menu") &&
        !event.target.closest(".mobile-menu-toggle")
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isUserMenuOpen, isLeftMenuOpen, isMobileMenuOpen, isMobileProfileMenuOpen]);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".search-container")) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);


  // Auto-close mobile menu when searching
  useEffect(() => {
    if (searchQuery && searchQuery.trim() !== '') {
      setIsMobileMenuOpen(false);
    }
  }, [searchQuery]);

  // Close mobile menu when screen size changes to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        // md breakpoint
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-xl text-slate-800 z-50 shadow-sm border-b border-slate-200/60 transition-all duration-300 hover:shadow-premium hover:bg-white/95">

      <div className="max-w-7xl 2xl:max-w-full 3xl:max-w-[2500px] mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 xs:h-16 md:h-20">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center space-x-1.5 xs:space-x-2 relative">
            <button
              onClick={onLogoClick}
              className="flex items-center focus:outline-none"
            >
              <img
                src={vLogo}
                alt="V Logo"
                className="h-9 xs:h-12 md:h-14 w-auto shadow-lg shadow-primary-500/10 group-hover:shadow-primary-500/30 group-hover:scale-110 animate-fade-in-zoom transition-all duration-500 ease-out"
              />
            </button>

            {/* Desktop Category Menu Button */}
            <button
              onClick={() => setIsLeftMenuOpen(!isLeftMenuOpen)}
              className={`left-menu-toggle hidden md:flex items-center justify-center p-2.5 rounded-full transition-all duration-300 relative group overflow-hidden ${isLeftMenuOpen ? 'bg-primary-50 text-primary-600 rotate-90' : 'hover:bg-white hover:shadow-lg text-slate-600 hover:text-primary-600'}`}
              title="Categories"
            >
              <span className={`absolute inset-0 bg-gradient-to-tr from-primary-50 to-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-full`} />
              <div className="relative z-10 transition-transform duration-300">
                {isLeftMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6 transform group-hover:scale-110" />
                )}
              </div>
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="mobile-menu-toggle md:hidden p-2 hover:bg-white hover:shadow-lg rounded-full transition-all duration-300 group relative active:scale-95"
            >
              <div className="relative z-10 transition-transform duration-300 transform group-hover:rotate-180">
                {isMobileMenuOpen ? (
                  <X className="w-6 h-6 text-slate-600 group-hover:text-primary-600" />
                ) : (
                  <Menu className="w-6 h-6 text-slate-600 group-hover:text-primary-600" />
                )}
              </div>
            </button>

            {/* Desktop Category Menu - Professional Redesign */}
            {isLeftMenuOpen && (
              <div
                className="left-menu fixed top-20 left-0 md:left-4 lg:left-8 mt-2 bg-white text-gray-800 rounded-xl shadow-2xl z-50 border border-gray-100 overflow-hidden animate-fade-in-zoom"
                style={{ height: '70vh', maxHeight: '700px' }}
                onMouseLeave={() => {
                  setActiveCategory(null);
                  setActiveSubcategory(null);
                }}
              >
                <div className="flex h-full w-[95vw] md:w-[90vw] max-w-[1100px]">
                  {/* Column 1: Categories (Sidebar) */}
                  <div className="w-1/4 min-w-[240px] bg-slate-50/50 backdrop-blur-sm border-r border-gray-200 overflow-y-auto py-4 scrollbar-thin">
                    <div className="px-6 py-2 pb-4 flex items-center space-x-2 border-b border-gray-200/50 mb-2">
                      <Menu className="w-4 h-4 text-slate-400" />
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Categories</span>
                    </div>
                    <div className="px-3 space-y-1">
                      {(menuTree || []).map((cat) => (
                        <a
                          key={cat.name}
                          href={`#category/${encodeURIComponent(slugify(cat.name))}`}
                          onMouseEnter={() => {
                            setActiveCategory(cat.name);
                            setActiveSubcategory(null);
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            setActiveCategory(cat.name);
                            setActiveSubcategory(null);
                          }}
                          className={`group flex items-center justify-between px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 hover:pl-6 ${activeCategory === cat.name
                            ? "bg-gradient-to-r from-primary-50 to-white text-primary-700 shadow-sm ring-1 ring-primary-100/50"
                            : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                            }`}
                        >
                          <span className="truncate">{cat.name}</span>
                          {activeCategory === cat.name && (
                            <svg className="w-4 h-4 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Column 2 & 3: Content Area */}
                  <div className="flex-1 flex bg-white">
                    {!activeCategory ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-10">
                        <div className="bg-gray-50 p-4 rounded-full mb-4">
                          <Menu className="w-8 h-8 text-gray-300" />
                        </div>
                        <p className="text-sm font-medium">Select a category to browse products</p>
                      </div>
                    ) : (
                      <div className="flex w-full h-full">
                        {(() => {
                          const cat = (menuTree || []).find(c => c.name === activeCategory);
                          const subs = cat && Array.isArray(cat.children) ? cat.children : [];
                          const activeSub = subs.find(s => s.name === activeSubcategory) || subs[0];

                          return (
                            <>
                              {/* Column 2: Subcategories */}
                              <div className="w-1/3 border-r border-gray-100 overflow-y-auto py-6 bg-white scrollbar-thin">
                                <div className="px-6 mb-4 flex items-center justify-between">
                                  <h3 className="font-bold text-slate-800 text-base">Subcategory</h3>
                                </div>
                                <div className="px-4 space-y-1">
                                  {subs.map((sub, idx) => (
                                    <a
                                      key={sub.name}
                                      href={`#subcategory/${encodeURIComponent(slugify(sub.name))}`}
                                      onMouseEnter={() => setActiveSubcategory(sub.name)}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setActiveSubcategory(sub.name);
                                      }}
                                      style={{ transitionDelay: `${idx * 30}ms` }}
                                      className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm transition-all duration-300 ${activeSub?.name === sub.name
                                        ? "bg-slate-50 text-slate-900 font-semibold shadow-sm ring-1 ring-gray-100"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                    >
                                      <span>{sub.name}</span>
                                      {activeSub?.name === sub.name && (
                                        <svg className="w-3.5 h-3.5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                      )}
                                    </a>
                                  ))}
                                </div>
                              </div >

                              {/* Column 3: Sub-Subcategories (Details) */}
                              <div className="flex-1 overflow-y-auto bg-gray-50/30 p-8 scrollbar-thin">
                                {
                                  activeSub ? (
                                    <div key={activeSub.name} className="animate-slide-in-right" >
                                      <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
                                        <h4 className="font-semibold text-gray-900">{activeSub.name}</h4>
                                      </div>

                                      {activeSub.children && activeSub.children.length > 0 ? (
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                          {activeSub.children.map(ss => (
                                            <a
                                              key={ss.name}
                                              href={`#sub-subcategory/${encodeURIComponent(slugify(ss.name))}`}
                                              onClick={(e) => {
                                                e.preventDefault();
                                                setIsLeftMenuOpen(false);
                                                onNavigateTaxonomy && onNavigateTaxonomy("subcategory", activeSub.name, ss.name);
                                              }}
                                              className="text-sm text-slate-600 hover:text-primary-700 hover:bg-slate-50 p-3 rounded-lg transition-all block truncate border border-transparent hover:border-slate-100 hover:shadow-sm"
                                            >
                                              {ss.name}
                                            </a>
                                          ))}
                                        </div>
                                      ) : (
                                        <div className="text-sm text-gray-400 italic">No further subcategories</div>
                                      )
                                      }
                                    </div>
                                  ) : (
                                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">Select a subcategory</div>
                                  )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-2xl 3xl:max-w-4xl mx-6 relative search-container">
            <div className="relative w-full z-50">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none transition-colors duration-300 group-focus-within:text-primary-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  isUserInitiatedSearch.current = true;
                  onSearchChange(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (!handleGlobalSearch(searchQuery)) {
                      onSearchSubmit && onSearchSubmit(searchQuery);
                    }
                    setShowSearchDropdown(false);
                  }
                }}
                onFocus={() => {
                  if (searchQuery && searchResults.length > 0) setShowSearchDropdown(true);
                }}
                placeholder="Search for products, brands, categories..."
                className="w-full px-4 py-3 pl-12 pr-4 text-slate-900 bg-slate-50/50 rounded-full border border-slate-200 hover:bg-white focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 focus:outline-none shadow-inner hover:shadow-lg transition-all duration-300 placeholder:text-slate-400"
              />
              {/* Desktop Search Dropdown */}
              {showSearchDropdown && (
                <SearchDropdown
                  query={searchQuery}
                  results={searchResults}
                  suggestions={searchSuggestions}
                  categoryCounts={searchCategoryCounts}
                  categories={matchedCategories}
                  isLoading={isSearching}
                  onProductClick={handleProductClick}
                  onCategoryClick={handleCategoryClick}
                  onSearchTermClick={(term) => {
                    onSearchChange(term);
                    // Use smart global search first (navigation to category/filter), fallback to standard search
                    if (!handleGlobalSearch(term)) {
                      onSearchSubmit && onSearchSubmit(term);
                    }
                    setShowSearchDropdown(false);
                    setIsMobileSearchOpen(false);
                  }}
                  onViewAllClick={(term) => {
                    // Force standard search submit, bypassing smart navigation
                    onSearchChange(term);
                    onSearchSubmit && onSearchSubmit(term);
                    setShowSearchDropdown(false);
                    setIsMobileSearchOpen(false);
                    if (searchInputRef.current) searchInputRef.current.blur();
                  }}
                />
              )}
            </div>
          </div>

          {/* Navigation Icons */}
          <div className="flex items-center space-x-1 md:space-x-4">


            {/* Mobile Search Icon */}
            <button
              onClick={() => {
                const newState = !isMobileSearchOpen;
                setIsMobileSearchOpen(newState);
                if (newState) {
                  setIsMobileMenuOpen(false);
                  setIsMobileProfileMenuOpen(false);
                }
                if (!newState && searchQuery) {
                  onSearchChange('');
                }
              }}
              className="p-2 md:hidden hover:bg-white hover:shadow-lg rounded-full transition-all duration-300 active:scale-95 text-slate-600 hover:text-primary-600"
              aria-label="Search"
            >
              <Search className="w-5 h-5 hover:scale-110 transition-transform" />
            </button>

            {/* Mobile Icons Section - Cart, Wishlist, Bulk Order, Profile */}
            <div className="flex md:hidden items-center space-x-1">
              {/* Cart Icon - Mobile */}
              {!isAdmin && (
                <button
                  onClick={onCartClick}
                  className="relative p-1.5 hover:bg-slate-200 rounded-full transition-colors"
                  aria-label="Cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                      {cartItemCount}
                    </span>
                  )}
                </button>
              )}

              {/* Wishlist Icon - Mobile (only when logged in) */}
              {isLoggedIn && !isAdmin && (
                <button
                  onClick={onFavoritesClick}
                  className="relative p-1.5 hover:bg-slate-200 rounded-full transition-colors"
                  aria-label="Wishlist"
                >
                  <Heart className="w-5 h-5" />
                  {favoritesCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                      {favoritesCount}
                    </span>
                  )}
                </button>
              )}

              {/* Profile Icon with Dropdown - Mobile */}
              {isLoggedIn && (
                <div className="relative mobile-profile-menu">
                  <button
                    onClick={() => {
                      setIsMobileProfileMenuOpen(!isMobileProfileMenuOpen);
                      setIsMobileSearchOpen(false);
                    }}
                    className="p-1.5 hover:bg-slate-200 rounded-full transition-colors"
                    aria-label="Profile"
                  >
                    <User className="w-5 h-5" />
                  </button>

                  {/* Mobile Profile Dropdown */}
                  {isMobileProfileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 z-50">
                      <div className="px-4 py-2 text-sm text-gray-700 border-b border-gray-100">
                        <div className="font-medium truncate">
                          {currentUser?.fullName || currentUser?.name || "User"}
                        </div>
                        <div className="text-gray-500 text-xs truncate">
                          {currentUser?.email}
                        </div>
                      </div>

                      {/* Admin Menu Items - Exclusive Display Logic */}
                      {currentUser && isAdminUser(currentUser) && (() => {
                        const canViewDashboard = hasPermission(currentUser, 'canViewDashboard');

                        // If user has dashboard permission, show ONLY Admin Dashboard
                        if (canViewDashboard) {
                          return (
                            <button
                              onClick={() => {
                                setIsMobileProfileMenuOpen(false);
                                window.location.hash = 'admin/dashboard';
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-primary-600 font-semibold hover:bg-primary-50 transition-colors border-b border-gray-100 flex items-center gap-2"
                            >
                              <Building size={16} />
                              Admin Dashboard
                            </button>
                          );
                        }

                        // If no dashboard permission, show all other permitted pages
                        const availablePages = getAvailableAdminPages(currentUser);

                        if (availablePages.length === 0) {
                          return null; // No admin access
                        }

                        return (
                          <>
                            {availablePages.map((page) => {
                              // Skip dashboard since user doesn't have access
                              if (page.id === 'dashboard') return null;

                              return (
                                <button
                                  key={page.id}
                                  onClick={() => {
                                    setIsMobileProfileMenuOpen(false);
                                    window.location.hash = `admin/${page.id}`;
                                  }}
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                                >
                                  {page.label}
                                </button>
                              );
                            })}
                          </>
                        );
                      })()}

                      {/* Regular Customer Menu Items - Only for non-admin users */}
                      {currentUser && !isAdminUser(currentUser) && (
                        <>
                          <button
                            onClick={() => {
                              setIsMobileProfileMenuOpen(false);
                              onOrdersClick && onOrdersClick();
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            My Orders
                          </button>

                          <button
                            onClick={() => {
                              setIsMobileProfileMenuOpen(false);
                              onAddressesClick && onAddressesClick();
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            My Addresses
                          </button>

                          {hasCompanyDetails && (
                            <button
                              onClick={() => {
                                setIsMobileProfileMenuOpen(false);
                                onCompanyDetailsClick && onCompanyDetailsClick();
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            >
                              My Company Details
                            </button>
                          )}
                        </>
                      )}

                      {/* Sign Out */}
                      <button
                        onClick={() => {
                          setIsMobileProfileMenuOpen(false);
                          onLogout();
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors border-t border-gray-100"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Login Button - Mobile (when not logged in) */}
              {!isLoggedIn && (
                <button
                  onClick={onLoginClick}
                  className="p-1.5 hover:bg-slate-200 rounded-full transition-colors"
                  aria-label="Login"
                >
                  <User className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Notification Bell - Mobile */}
            {isLoggedIn && (
              <div className="md:hidden">
                <NotificationButton mode="light" />
              </div>
            )}

            {/* Login/User Menu - Desktop Only */}
            {isLoggedIn ? (
              <div className="relative user-menu hidden md:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2 p-1.5 md:p-2 rounded-full transition-all duration-300 hover:bg-white hover:shadow-md group border border-transparent hover:border-slate-100"
                >
                  <span className="text-xs md:text-sm text-slate-600 font-medium group-hover:text-primary-600 transition-colors">
                    Hi, {currentUser?.fullName || currentUser?.name || "User"}
                  </span>
                  <div className="bg-slate-100 p-1 rounded-full group-hover:bg-primary-50 transition-colors">
                    <User className="w-5 h-5 md:w-6 md:h-6 text-slate-600 group-hover:text-primary-600" />
                  </div>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-auto min-w-[12rem] max-w-[90vw] sm:max-w-sm bg-white rounded-xl shadow-2xl py-2 z-50 ring-1 ring-black/5 animate-fade-in-zoom">
                    <div className="px-4 py-2 text-sm text-gray-700 border-b border-gray-100 space-y-0.5">
                      <div className="font-medium break-words whitespace-normal">
                        {currentUser?.fullName || currentUser?.name || "User"}
                      </div>
                      <div className="text-gray-500 break-words whitespace-normal">
                        {currentUser?.email}
                      </div>
                    </div>

                    {/* Admin Menu Items - Exclusive Display Logic */}
                    {currentUser && isAdminUser(currentUser) && (() => {
                      const canViewDashboard = hasPermission(currentUser, 'canViewDashboard');

                      // If user has dashboard permission, show ONLY Admin Dashboard
                      if (canViewDashboard) {
                        return (
                          <button
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              window.location.hash = 'admin/dashboard';
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-primary-600 font-semibold hover:bg-primary-50 transition-colors border-b border-gray-100 flex items-center gap-2"
                          >
                            <Building size={16} />
                            Admin Dashboard
                          </button>
                        );
                      }

                      // If no dashboard permission, show all other permitted pages
                      const availablePages = getAvailableAdminPages(currentUser);

                      if (availablePages.length === 0) {
                        return null; // No admin access at all
                      }

                      return (
                        <>
                          {availablePages.map((page) => {
                            // Skip dashboard in this list since user doesn't have access
                            if (page.id === 'dashboard') return null;

                            return (
                              <button
                                key={page.id}
                                onClick={() => {
                                  setIsUserMenuOpen(false);
                                  window.location.hash = `admin/${page.id}`;
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                {page.label}
                              </button>
                            );
                          })}
                        </>
                      );
                    })()}

                    {/* Regular Customer Menu Items - Only for non-admin users */}
                    {currentUser && !isAdminUser(currentUser) && (
                      <>
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onOrdersClick && onOrdersClick();
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          My Orders
                        </button>

                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onAddressesClick && onAddressesClick();
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          My Addresses
                        </button>

                        {hasCompanyDetails && (
                          <button
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              onCompanyDetailsClick && onCompanyDetailsClick();
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            My Company Details
                          </button>
                        )}
                      </>
                    )}

                    {/* Sign Out - Always visible */}
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onLogout();
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors border-t border-gray-100"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onLoginClick}
                className="hidden md:flex px-6 py-2.5 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-full font-bold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:-translate-y-1 hover:scale-105 transform transition-all duration-300 text-sm md:text-base items-center gap-2 group animate-pulse-soft"
              >
                <span>Login</span>
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            )}

            {/* Notification Bell - Desktop */}
            {isLoggedIn && (
              <div className="relative hidden md:block" title="Notifications">
                <NotificationButton mode="light" />
              </div>
            )}

            {/* Cart Icon - Desktop Only (always visible) */}
            {!isAdmin && (
              <button
                onClick={onCartClick}
                className="relative hidden md:block p-2.5 group hover:bg-white hover:shadow-lg rounded-full transition-all duration-300"
              >
                <ShoppingCart className="w-5 h-5 md:w-6 md:h-6 text-slate-600 group-hover:text-primary-600 group-hover:scale-110 transition-transform duration-300" />
                {cartItemCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center shadow-sm animate-bounce">
                    {cartItemCount}
                  </span>
                )}
              </button>
            )}

            {/* Favorites Icon - Desktop Only (hide when logged out) */}
            {isLoggedIn && !isAdmin && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onFavoritesClick();
                }}
                className="relative hidden md:block p-2.5 group hover:bg-white hover:shadow-lg rounded-full transition-all duration-300"
              >
                <Heart className="w-5 h-5 md:w-6 md:h-6 text-slate-600 group-hover:text-pink-500 group-hover:scale-110 transition-transform duration-300" />
                {favoritesCount > 0 && (
                  <span className="absolute top-0 right-0 bg-pink-500 text-white text-[10px] font-bold rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center shadow-sm animate-pulse">
                    {favoritesCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div >

        {/* Mobile Search */}
        {
          isMobileSearchOpen && (
            <div className="md:hidden pb-3 animate-fade-in">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    isUserInitiatedSearch.current = true;
                    onSearchChange(e.target.value);
                    if (e.target.value.trim()) {
                      setIsMobileMenuOpen(false);
                    }
                  }}
                  onFocus={() => {
                    setIsMobileMenuOpen(false);
                  }}
                  placeholder="Search products..."
                  className="w-full px-4 py-2.5 pl-10 text-gray-900 bg-white rounded-full border-0 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (!handleGlobalSearch(searchQuery)) {
                        onSearchSubmit && onSearchSubmit(searchQuery);
                      }
                      setIsMobileSearchOpen(false);
                    }
                  }}
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                {searchQuery && (
                  <button
                    onClick={() => {
                      onSearchChange('');
                      setIsMobileSearchOpen(false);
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {/* Mobile Search Dropdown */}
              {showSearchDropdown && searchQuery && (
                <div className="px-2 mt-2">
                  <SearchDropdown
                    query={searchQuery}
                    results={searchResults}
                    suggestions={searchSuggestions}
                    categoryCounts={searchCategoryCounts}
                    categories={matchedCategories}
                    isLoading={isSearching}
                    onProductClick={handleProductClick}
                    onCategoryClick={handleCategoryClick}
                    onSearchTermClick={(term) => {
                      onSearchChange(term);
                      onSearchSubmit && onSearchSubmit(term);
                      setShowSearchDropdown(false);
                      setIsMobileSearchOpen(false);
                    }}
                    onViewAllClick={(term) => {
                      // Force standard search submit for mobile too
                      onSearchChange(term);
                      onSearchSubmit && onSearchSubmit(term);
                      setShowSearchDropdown(false);
                      setIsMobileSearchOpen(false);
                      if (mobileSearchInputRef.current) mobileSearchInputRef.current.blur();
                    }}
                  />
                </div>
              )}
            </div>
          )
        }
      </div >

      {/* Mobile Menu Overlay */}
      {
        isMobileMenuOpen && createPortal(
          <div className="fixed inset-0 z-[60] md:hidden">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            ></div>
            <div className="mobile-menu fixed top-0 left-0 w-[85vw] max-w-sm h-full bg-white text-gray-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out border-r border-gray-100">
              {/* Mobile Menu Header */}
              <div className="p-5 flex items-center justify-between flex-shrink-0 border-b border-gray-100 bg-gray-50/50 backdrop-blur-md">
                <div className="flex items-center space-x-3">
                  <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-100">
                    <img src={vLogo} alt="V Logo" className="h-8 w-auto" />
                  </div>
                  <span className="font-bold text-lg tracking-wide text-gray-900">Menu</span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500 hover:text-gray-900"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Mobile Menu Content */}
              <div className="flex flex-col flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                {/* User Profile Section */}
                {isLoggedIn && (
                  <div className="p-5 border-b border-gray-100 bg-gray-50/30">
                    <div className="flex items-center space-x-4">
                      <div className="bg-gradient-to-tr from-primary-500 to-indigo-500 rounded-full p-0.5">
                        <div className="bg-white rounded-full p-1">
                          <User className="w-6 h-6 text-primary-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate">
                          {currentUser?.fullName || currentUser?.name || "User"}
                        </div>
                        <div className="text-sm text-gray-500 truncate">
                          {currentUser?.email}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Links */}
                <nav className="flex-1 p-4 space-y-6">

                  {/* Primary Links */}
                  <div className="space-y-2 animate-slide-in-right" style={{ animationDelay: '0ms' }}>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onHomeClick && onHomeClick();
                      }}
                      className="w-full flex items-center space-x-4 px-4 py-3 text-left hover:bg-gray-50 rounded-xl transition-all group"
                    >
                      <Home className="w-5 h-5 text-gray-400 group-hover:text-primary-600 transition-colors" />
                      <span className="font-medium text-gray-700 group-hover:text-primary-700">Home</span>
                    </button>
                  </div>

                  {/* Categories Section */}
                  {menuTree && menuTree.length > 0 && (
                    <div className="space-y-3">
                      <div className="px-4 text-xs font-bold uppercase tracking-widest text-gray-400">
                        Categories
                      </div>
                      <div className="space-y-1">
                        {menuTree.map((category, index) => (
                          <div
                            key={category.name}
                            className="overflow-hidden rounded-xl transition-all animate-slide-in-right"
                            style={{ animationDelay: `${(index + 1) * 50}ms` }}
                          >
                            <div
                              className={`flex items-center w-full transition-colors ${expandedCategory === category.name ? 'bg-primary-50' : 'hover:bg-gray-50'
                                }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setIsMobileMenuOpen(false);
                                  onNavigateTaxonomy && onNavigateTaxonomy("category", category.name);
                                }}
                                className="flex-1 px-4 py-3 text-left flex items-center"
                              >
                                <span className={`font-medium transition-colors ${expandedCategory === category.name ? 'text-primary-700' : 'text-gray-700'
                                  }`}>
                                  {category.name}
                                </span>
                              </button>
                              {category.children && category.children.length > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (expandedCategory === category.name) {
                                      setExpandedCategory(null);
                                    } else {
                                      setExpandedCategory(category.name);
                                      setExpandedSubcategory(null);
                                    }
                                  }}
                                  className={`p-3 transition-colors ${expandedCategory === category.name ? 'text-primary-600' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                  <span className={`block transform transition-transform duration-300 ${expandedCategory === category.name ? "rotate-90" : ""
                                    }`}>
                                    ›
                                  </span>
                                </button>
                              )}
                            </div>

                            {/* Level 2: Subcategories */}
                            {expandedCategory === category.name && category.children && (
                              <div className="bg-gray-50 animate-fade-in-zoom space-y-1 py-1 border-l-2 border-primary-100 ml-4 my-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMobileMenuOpen(false);
                                    onNavigateTaxonomy && onNavigateTaxonomy("category", category.name);
                                  }}
                                  className="w-full px-6 py-2 text-left text-sm text-primary-600 font-medium hover:text-primary-700 hover:bg-primary-50/50"
                                >
                                  View All {category.name}
                                </button>

                                {category.children.map((subcategory) => (
                                  <div key={subcategory.name}>
                                    <div className="flex items-center w-full">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setIsMobileMenuOpen(false);
                                          onNavigateTaxonomy && onNavigateTaxonomy("subcategory", subcategory.name);
                                        }}
                                        className="flex-1 pl-6 pr-4 py-2.5 text-left text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                                      >
                                        {subcategory.name}
                                      </button>
                                      {subcategory.children && subcategory.children.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (expandedSubcategory === subcategory.name) {
                                              setExpandedSubcategory(null);
                                            } else {
                                              setExpandedSubcategory(subcategory.name);
                                            }
                                          }}
                                          className="p-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                          <span className={`block transform transition-transform duration-200 ${expandedSubcategory === subcategory.name ? "rotate-90" : ""
                                            }`}>
                                            ›
                                          </span>
                                        </button>
                                      )}
                                    </div>

                                    {/* Level 3: Sub-Subcategories */}
                                    {expandedSubcategory === subcategory.name && subcategory.children && (
                                      <div className="bg-white py-1 animate-fade-in border-l border-gray-200 ml-6">
                                        <button
                                          className="w-full text-left pl-6 pr-4 py-2 text-xs font-medium text-primary-500 hover:text-primary-600"
                                          onClick={() => {
                                            setIsMobileMenuOpen(false);
                                            onNavigateTaxonomy && onNavigateTaxonomy("subcategory", subcategory.name);
                                          }}
                                        >
                                          View All
                                        </button>
                                        {subcategory.children.map((ss) => (
                                          <button
                                            key={ss.name}
                                            onClick={() => {
                                              setIsMobileMenuOpen(false);
                                              onNavigateTaxonomy && onNavigateTaxonomy("subcategory", subcategory.name, ss.name);
                                            }}
                                            className="w-full text-left pl-6 pr-4 py-2 text-sm text-gray-500 hover:text-gray-900 hover:translate-x-1 transition-all"
                                          >
                                            {ss.name}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Secondary Links */}
                  <div className="pt-6 border-t border-gray-100 space-y-2 animate-slide-in-right" style={{ animationDelay: '300ms' }}>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onAboutClick && onAboutClick();
                      }}
                      className="w-full flex items-center space-x-4 px-4 py-3 text-left hover:bg-gray-50 rounded-xl transition-all group"
                    >
                      <Info className="w-5 h-5 text-gray-400 group-hover:text-primary-600 transition-colors" />
                      <span className="font-medium text-gray-700 group-hover:text-primary-700">About Us</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onContactClick && onContactClick();
                      }}
                      className="w-full flex items-center space-x-4 px-4 py-3 text-left hover:bg-gray-50 rounded-xl transition-all group"
                    >
                      <Phone className="w-5 h-5 text-gray-400 group-hover:text-primary-600 transition-colors" />
                      <span className="font-medium text-gray-700 group-hover:text-primary-700">Contact Support</span>
                    </button>

                    {isLoggedIn && (
                      <button
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          onLogout && onLogout();
                        }}
                        className="w-full flex items-center space-x-4 px-4 py-3 text-left hover:bg-red-50 rounded-xl transition-all group mt-4"
                      >
                        <User className="w-5 h-5 text-red-500 group-hover:text-red-700 transition-colors" />
                        <span className="font-medium text-red-500 group-hover:text-red-700">Sign Out</span>
                      </button>
                    )}
                  </div>
                </nav>
              </div>
            </div>
          </div>,
          document.body
        )
      }
    </header >
  );
};



export default Header;