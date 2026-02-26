import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Zap, Star, Shield, Truck, Headphones, ArrowUp, Mail, Send, CheckCircle, Clock } from 'lucide-react';
import ProductCard from '../components/ProductCard';

import { useReducedMotion, getAnimationClasses } from '../hooks/useReducedMotion';
import LoadingSpinner from '../components/LoadingSpinner';

const Home = ({ products = [], allProducts = [], onAddToCart, onAddToWishlist, onCategorySelect, onOpenDetails, favorites = [], categories = [] }) => {
  // Hero component state
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Wrapper for Add to Cart to show global loader
  const handleAddToCart = async (product) => {
    setIsGlobalLoading(true);
    try {
      await onAddToCart(product);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  // Categories component state - separate refs for desktop and mobile
  const scrollContainerDesktop = useRef(null);
  const scrollContainerMobile = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);



  // Reduced motion support
  const prefersReducedMotion = useReducedMotion();

  // Scroll to Top Logic
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show button when scrolled down > 300px
      const isScrolledDown = window.scrollY > 300;

      // Check if we're near the bottom to avoid overlapping footer
      // Adjust offset based on footer height (approx 400px)
      const isNearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100;

      setShowScrollTop(isScrolledDown && !isNearBottom);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const defaultCategories = categories && categories.length ? categories : [];

  // Get featured products for hero slides (memoized for performance)
  const featuredProducts = useMemo(() => {
    const featured = products.filter(p => p.raw?.marketing?.isFeatured);
    return featured.length >= 4 ? featured.slice(0, 4) : products.slice(0, 4);
  }, [products]);

  const normalizeImageUrl = (url) => {
    if (typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (!trimmed || trimmed.toLowerCase() === 'n/a' || trimmed === '-') return null;
    if (trimmed.startsWith('//')) return `https:${trimmed}`;
    return trimmed;
  };

  // Build slides from first offers-image per collection (subcategory), using full list when available
  const sourceForHero = (Array.isArray(allProducts) && allProducts.length) ? allProducts : featuredProducts;
  const slides = sourceForHero.map((product, index) => {
    const accentColors = [
      "from-primary-600 to-purple-600",
      "from-green-600 to-teal-600",
      "from-orange-600 to-red-600",
      "from-indigo-600 to-blue-600"
    ];

    const collection = product.raw?.anchor?.subcategory || product.category || 'Electrical';

    // Prefer backend offer image for hero banner (support multiple possible keys/shapes)
    const rawImages = product?.raw?.characteristics?.images || {};
    const possibleImageSources = [
      rawImages?.offers,
      rawImages?.offer,
      rawImages?.offerImage,
      rawImages?.hero,
      rawImages?.banner,
      rawImages?.promo,
      product?.raw?.marketing?.offerImage,
      product?.raw?.marketing?.heroImage,
      product?.raw?.marketing?.bannerImage,
      product?.['offers-image'],
      product?.['offer-image'],
      product?.['hero-image'],
    ];

    let offersImageUrl = null;
    for (const candidate of possibleImageSources) {
      if (!candidate) continue;
      if (typeof candidate === 'string') {
        const normalized = normalizeImageUrl(candidate);
        if (normalized) { offersImageUrl = normalized; break; }
      } else if (Array.isArray(candidate)) {
        const firstValid = candidate.find((v) => {
          const n = normalizeImageUrl(v);
          return typeof n === 'string' && n.length > 0;
        });
        if (firstValid) { offersImageUrl = normalizeImageUrl(firstValid); break; }
      } else if (typeof candidate === 'object') {
        const url = candidate.url || candidate.src || candidate.href;
        const normalized = normalizeImageUrl(url);
        if (normalized) { offersImageUrl = normalized; break; }
      }
    }

    // If no offers image, skip this product for Hero (do not fall back to primary)
    if (!offersImageUrl) return null;

    return {
      id: index + 1,
      product: product,
      title: product['product-title'],
      subtitle: `${collection} Collection`,
      description: product.raw?.characteristics?.description ||
        `Discover our premium ${collection.toLowerCase()} products. High quality, reliable performance, and excellent value.`,
      image: offersImageUrl,
      cta1: `Shop ${collection}`,
      cta2: "View Details",
      accent: accentColors[index % accentColors.length],
      category: collection
    };
  }).filter(Boolean);

  // Ensure we always have at least one slide with professional content
  const finalSlides = slides.length > 0 ? slides : [{
    id: 1,
    product: null,
    title: 'Professional Electrical Solutions',
    subtitle: 'Premium Quality • Certified Products • Trusted Performance',
    description: 'Discover VIKOSHIYA\'s comprehensive range of professional-grade electrical products. From LED lighting to industrial switches, we provide certified solutions that meet the highest safety and performance standards.',
    image: 'https://www.hafele.co.uk/INTERSHOP/static/WFS/Haefele-HUK-Site/-/Haefele-HUK/en_GB/opentext/assets/huk/special-offers-header.jpg',
    cta1: 'Explore Products',
    cta2: 'Learn More',
    accent: 'from-blue-600 to-indigo-600',
    category: 'Electrical'
  }];

  // Hero Auto slide functionality
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % finalSlides.length);
    }, 5000); // 5 seconds

    return () => clearInterval(interval);
  }, [finalSlides.length]);

  // Keep currentSlide in range if slides shrink
  useEffect(() => {
    if (currentSlide >= finalSlides.length) {
      setCurrentSlide(0);
    }
  }, [finalSlides.length, currentSlide]);

  // Categories scroll functionality - FIXED
  const checkScrollButtons = useCallback(() => {
    const isMobile = window.innerWidth < 768;
    const container = isMobile ? scrollContainerMobile.current : scrollContainerDesktop.current;

    if (container) {
      const { scrollLeft, scrollWidth, clientWidth } = container;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
    }
  }, []);

  useEffect(() => {
    // Initial check
    const timer = setTimeout(() => {
      checkScrollButtons();
    }, 100);

    const handleResize = () => {
      checkScrollButtons();
    };

    window.addEventListener('resize', handleResize);

    const desktopContainer = scrollContainerDesktop.current;
    const mobileContainer = scrollContainerMobile.current;

    if (desktopContainer) {
      desktopContainer.addEventListener('scroll', checkScrollButtons);
    }
    if (mobileContainer) {
      mobileContainer.addEventListener('scroll', checkScrollButtons);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      if (desktopContainer) {
        desktopContainer.removeEventListener('scroll', checkScrollButtons);
      }
      if (mobileContainer) {
        mobileContainer.removeEventListener('scroll', checkScrollButtons);
      }
    };
  }, [defaultCategories, checkScrollButtons]);

  // Hero navigation functions
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % finalSlides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + finalSlides.length) % finalSlides.length);
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  // Categories scroll functions - FIXED
  const scrollLeft = useCallback(() => {
    const isMobile = window.innerWidth < 768;
    const container = isMobile ? scrollContainerMobile.current : scrollContainerDesktop.current;

    if (container) {
      const scrollAmount = isMobile ? 220 : 320;
      container.scrollBy({
        left: -scrollAmount,
        behavior: 'smooth'
      });

      // Update buttons after scroll
      setTimeout(() => checkScrollButtons(), 400);
    }
  }, [checkScrollButtons]);

  const scrollRight = useCallback(() => {
    const isMobile = window.innerWidth < 768;
    const container = isMobile ? scrollContainerMobile.current : scrollContainerDesktop.current;

    if (container) {
      const scrollAmount = isMobile ? 220 : 320;
      container.scrollBy({
        left: scrollAmount,
        behavior: 'smooth'
      });

      // Update buttons after scroll
      setTimeout(() => checkScrollButtons(), 400);
    }
  }, [checkScrollButtons]);

  // Handle category selection - use the prop if available, otherwise log (memoized)
  const handleCategorySelect = useCallback((categoryName) => {
    if (onCategorySelect) {
      onCategorySelect(categoryName);
    }
  }, [onCategorySelect]);

  // Handle hero button clicks (memoized)
  const handleHeroCta1 = useCallback((slide) => {
    if (slide.category) {
      handleCategorySelect(slide.category);
    }
  }, [handleCategorySelect]);

  const handleHeroCta2 = useCallback((slide) => {
    if (slide.product && onOpenDetails) {
      onOpenDetails(slide.product);
    }
  }, [onOpenDetails]);



  return (
    <div>
      {/* Global Loading Overlay */}
      {isGlobalLoading && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="bg-white/90 backdrop-blur-md p-8 rounded-2xl shadow-2xl flex flex-col items-center">
            <LoadingSpinner size="lg" color="primary" showText={true} text="Adding to Cart..." />
          </div>
        </div>
      )}

      {/* Hero Section */}
      {/* Hero Section - Premium Cinematic Redesign */}
      {/* Hero Section - Premium Cinematic Redesign */}
      <section className="relative h-[85vh] min-h-[450px] sm:min-h-[600px] w-full overflow-hidden bg-gray-900 group">
        {/* Slides */}
        <div className="absolute inset-0 w-full h-full">
          {finalSlides.map((slide, index) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
            >
              {/* Background Image with Slow Zoom */}
              <div className="absolute inset-0 overflow-hidden">
                <img
                  src={slide.image}
                  alt={slide.title || 'Hero Image'}
                  className={`w-full h-full object-cover transition-transform duration-[10000ms] ease-linear ${index === currentSlide ? 'scale-110' : 'scale-100'
                    }`}
                  onError={(e) => {
                    e.target.src = 'https://www.hafele.co.uk/INTERSHOP/static/WFS/Haefele-HUK-Site/-/Haefele-HUK/en_GB/opentext/assets/huk/special-offers-header.jpg';
                  }}
                />
                {/* Cinema-grade Overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-gray-950/90 via-gray-950/50 to-transparent"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950/90 via-transparent to-transparent"></div>
              </div>

              {/* Content Container */}
              <div className="absolute inset-0 flex items-center justify-center sm:justify-start">
                <div className="max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[2500px] w-full mx-auto px-4 xs:px-6 sm:px-8 lg:px-12 flex flex-col items-center sm:items-start text-center sm:text-left">
                  <div className={`max-w-3xl transform transition-all duration-1000 flex flex-col items-center sm:items-start ${index === currentSlide ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                    }`}>
                    {/* Badge */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 mb-4 sm:mb-6 animate-fade-in-up shadow-lg">
                      <span className="relative flex h-2 w-2 sm:h-3 sm:w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 sm:h-3 sm:w-3 bg-primary-500"></span>
                      </span>
                      <span className="text-white/95 text-[10px] xxs:text-xs sm:text-sm font-medium tracking-wide">
                        {slide.subtitle || 'Premium Collection'}
                      </span>
                    </div>

                    {/* Title - Optimized for laptops and small screens */}
                    <h1 className="text-3xl xxs:text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-white mb-4 sm:mb-6 leading-[1.1] tracking-tight drop-shadow-2xl lg:pr-12 line-clamp-3 animate-slide-in-right break-words max-w-full" style={{ animationDelay: '200ms' }}>
                      {slide.title}
                    </h1>

                    {/* Description */}
                    <p className="text-sm xxs:text-base sm:text-lg md:text-xl text-gray-200 mb-6 sm:mb-8 leading-relaxed max-w-xl md:max-w-2xl sm:border-l-4 border-primary-500 sm:pl-6 drop-shadow-md line-clamp-3 sm:line-clamp-4 animate-slide-up-fade" style={{ animationDelay: '400ms' }}>
                      {slide.description}
                    </p>

                    {/* CTAs */}
                    <div className="flex flex-col xs:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
                      <button
                        onClick={() => handleHeroCta1(slide)}
                        className="group relative px-6 py-3.5 sm:px-8 sm:py-4 bg-white text-gray-900 rounded-full font-bold text-sm sm:text-lg overflow-hidden transition-all hover:scale-105 hover:shadow-[0_0_40px_-10px_rgba(255,255,255,0.4)] w-full sm:w-auto flex justify-center items-center shadow-lg"
                      >
                        <span className="relative z-10 flex items-center gap-2">
                          {slide.cta1} <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 rotate-45 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                        </span>
                      </button>

                      <button
                        onClick={() => handleHeroCta2(slide)}
                        className="group px-6 py-3.5 sm:px-8 sm:py-4 bg-white/5 border border-white/30 text-white rounded-full font-bold text-sm sm:text-lg backdrop-blur-md transition-all hover:bg-white/10 hover:border-white w-full sm:w-auto flex justify-center items-center gap-2 shadow-lg"
                      >
                        {slide.cta2}
                        <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>


      </section>

      {/* Categories Section */}
      <motion.section
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.8 }}
        className="py-4 md:py-8 bg-gradient-to-br from-gray-50 via-white to-primary-500"
        id="categories"
      >
        <div className="max-w-7xl 2xl:max-w-full 3xl:max-w-[2500px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-1">
          <div className="text-center mb-8 xs:mb-12 md:mb-16">
            <div className="inline-block px-4 py-1.5 xs:px-6 xs:py-2 bg-primary-100 rounded-full mb-4 xs:mb-6">
              <span className="text-primary-800 text-xs xs:text-sm font-semibold tracking-wide uppercase">Product Categories</span>
            </div>
            <h2 className="text-xl xxs:text-2xl xs:text-3xl md:text-5xl font-bold text-gray-900 mb-3 xs:mb-6 tracking-tight">
              Shop by <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-purple-600">Category</span>
            </h2>
            <p className="text-xs xs:text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed px-2">
              Discover our comprehensive range of premium electrical products
            </p>
          </div>

          <div className="relative group/container">
            {/* Left Arrow - Only if > 4 categories */}
            {defaultCategories.length > 4 && (
              <button
                onClick={scrollLeft}
                disabled={!canScrollLeft}
                className={`hidden md:block absolute left-0 md:left-2 top-1/2 -translate-y-1/2 z-20 bg-gradient-to-r from-primary-600 to-primary-700 shadow-2xl rounded-full p-3 md:p-4 transition-all duration-300 border border-primary-500 group/btn ${canScrollLeft
                  ? 'opacity-100 hover:scale-110 hover:from-primary-700 hover:to-primary-800 cursor-pointer'
                  : 'opacity-30 cursor-not-allowed'
                  } md:opacity-0 md:group-hover/container:opacity-100`}
                aria-label="Scroll left"
              >
                <ChevronLeft className={`w-5 h-5 md:w-6 md:h-6 text-white transition-transform ${canScrollLeft ? 'group-hover/btn:-translate-x-0.5' : ''
                  }`} />
              </button>
            )}

            {/* Right Arrow - Only if > 4 categories */}
            {defaultCategories.length > 4 && (
              <button
                onClick={scrollRight}
                disabled={!canScrollRight}
                className={`hidden md:block absolute right-0 md:right-2 top-1/2 -translate-y-1/2 z-20 bg-gradient-to-r from-primary-600 to-primary-700 shadow-2xl rounded-full p-3 md:p-4 transition-all duration-300 border border-primary-500 group/btn ${canScrollRight
                  ? 'opacity-100 hover:scale-110 hover:from-primary-700 hover:to-primary-800 cursor-pointer'
                  : 'opacity-30 cursor-not-allowed'
                  } md:opacity-0 md:group-hover/container:opacity-100`}
                aria-label="Scroll right"
              >
                <ChevronRight className={`w-5 h-5 md:w-6 md:h-6 text-white transition-transform ${canScrollRight ? 'group-hover/btn:translate-x-0.5' : ''
                  }`} />
              </button>
            )}

            {/* Desktop: Horizontal Scrollable Container */}
            <div className="hidden md:block">
              <div
                ref={scrollContainerDesktop}
                className="flex overflow-x-auto scrollbar-hide gap-6 px-12 py-4 2xl:gap-8 2xl:px-16 3xl:gap-10 3xl:px-20"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {defaultCategories.map((category, index) => (
                  <a
                    key={category.id}
                    href={`#category-${category.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleCategorySelect(category.name);
                    }}
                    className="group flex flex-col flex-shrink-0 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xl transition-all duration-700 hover:-translate-y-4 hover:shadow-2xl hover:border-primary-200 w-[300px] 2xl:w-[380px] 3xl:w-[500px] transform opacity-100 translate-y-0 scale-100"
                    style={{
                      transitionDelay: `${index * 150}ms`
                    }}
                  >
                    <div className="relative h-40 2xl:h-52 3xl:h-72 overflow-hidden">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary-900/90 via-primary-900/50 to-transparent"></div>
                      <div className="absolute top-4 right-4">
                        <div className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <div className="p-8 2xl:p-10 3xl:p-12 text-center flex-1 flex flex-col justify-center">
                      <h3 className="font-bold text-gray-900 mb-3 text-xl 2xl:text-2xl 3xl:text-3xl leading-tight group-hover:text-primary-700 transition-colors">
                        {category.name}
                      </h3>
                      <p className="text-base 2xl:text-lg 3xl:text-xl text-gray-600 font-medium mb-2">
                        {category.productCount} products
                      </p>
                      <div className="w-12 3xl:w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {/* Mobile: Horizontal Scrollable Container */}
            <div className="md:hidden">
              <div
                ref={scrollContainerMobile}
                className="flex overflow-x-auto scrollbar-hide gap-3 xs:gap-4 px-2.5 xs:px-4 py-4"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {defaultCategories.map((category, index) => (
                  <a
                    key={category.id}
                    href={`#category-${category.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleCategorySelect(category.name);
                    }}
                    className="group flex flex-col flex-shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-md transition-all duration-500 hover:-translate-y-2 hover:shadow-xl w-[120px] xxs:w-[140px] xs:w-[200px] transform opacity-100 translate-y-0 scale-100"
                    style={{
                      transitionDelay: `${index * 100}ms`
                    }}
                  >
                    <div className="relative h-20 xs:h-24 overflow-hidden">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary-900/80 via-primary-900/40 to-transparent"></div>
                    </div>
                    <div className="p-2 xs:p-4 text-center flex-1 flex flex-col justify-center">
                      <h3 className="font-semibold text-gray-900 mb-0.5 xs:mb-1 text-xs xs:text-sm leading-tight group-hover:text-primary-900 transition-colors line-clamp-1">
                        {category.name}
                      </h3>
                      <p className="text-[9px] xs:text-xs text-gray-500 font-medium whitespace-nowrap">
                        {category.productCount} products
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Promotional Banner */}
      {/* <section className="py-8 px-3 xs:px-4">
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto rounded-3xl overflow-hidden relative bg-gray-900 text-white shadow-2xl group">
          <div className="absolute inset-0">
            <img src="https://images.unsplash.com/photo-1550009158-9ebf69173e03?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" alt="Electronics Background" className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-[2s]" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent"></div>
          </div>

          <div className="relative z-10 p-6 xs:p-8 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12">
            <div className="max-w-xl space-y-4 md:space-y-6 text-center md:text-left">
              <div className="inline-block px-4 py-1.5 bg-red-500/90 text-white text-[10px] md:text-xs font-bold rounded-full uppercase tracking-wider animate-pulse shadow-lg shadow-red-500/20">
                Limited Time Offer
              </div>
              <h2 className="text-3xl xs:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                Upgrade Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Workspace</span>
              </h2>
              <p className="text-gray-300 text-sm md:text-lg leading-relaxed">
                Get up to <span className="text-yellow-400 font-bold">40% OFF</span> on premium electrical components and smart home devices. Don't miss out!
              </p>

              <div className="flex flex-col xs:flex-row gap-3 xs:gap-4 justify-center md:justify-start pt-2">
                <button className="px-6 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-all hover:scale-105 shadow-lg active:scale-95">
                  Shop Sale
                </button>
                <button className="px-6 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transition-all hover:scale-105 active:scale-95">
                  View Catalog
                </button>
              </div>
            </div>

            <div className="flex gap-2 xs:gap-3 md:gap-4 drop-shadow-2xl">
              {['02', '14', '35', '56'].map((num, i) => (
                <div key={i} className="flex flex-col items-center group/timer">
                  <div className="w-12 h-12 xs:w-14 xs:h-14 md:w-20 md:h-20 bg-white/10 backdrop-blur-md rounded-xl md:rounded-2xl border border-white/10 flex items-center justify-center text-lg xs:text-xl md:text-3xl font-bold mb-1 md:mb-2 shadow-inner group-hover/timer:border-primary-400/50 transition-colors">
                    {num}
                  </div>
                  <span className="text-[9px] xs:text-[10px] md:text-xs text-gray-400 uppercase tracking-widest font-medium">
                    {['Days', 'Hrs', 'Mins', 'Secs'][i]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section> */}

      {/* Product Grid Section */}
      {products && products.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.8 }}
          id="products"
          className="py-4 xs:py-6 sm:py-8 md:py-10 bg-gradient-to-br from-white via-gray-50 to-primary-500"
        >
          <div className="max-w-7xl 2xl:max-w-full 3xl:max-w-[2500px] mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-6 xxs:mb-8 xs:mb-10 sm:mb-12 md:mb-16">
              <div className="inline-block px-3 xs:px-4 sm:px-6 py-1.5 xs:py-2 bg-yellow-100 rounded-full mb-3 xxs:mb-4 xs:mb-5 sm:mb-6">
                <span className="text-yellow-800 text-[10px] xs:text-xs sm:text-sm font-semibold tracking-wide uppercase">Best Sellers</span>
              </div>
              <h2 className="text-xl xxs:text-2xl xs:text-3xl md:text-5xl font-bold text-gray-900 mb-2 xxs:mb-3 xs:mb-4 sm:mb-6 tracking-tight px-2">
                Featured <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-500 to-orange-500">Products</span>
              </h2>
              <p className="text-[10px] xxs:text-xs xs:text-sm sm:text-base md:text-lg lg:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed mb-4 xs:mb-5 sm:mb-6 md:mb-8 px-2">
                Handpicked premium electrical products with exceptional quality
              </p>
              <div className="w-12 xs:w-20 sm:w-24 md:w-32 h-0.5 xs:h-1 bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 mx-auto rounded-full"></div>
            </div>

            {/* GRID COLS: grid-cols-1 for 320px screens, then scales up */}
            <motion.div
              className="grid grid-cols-1 mob-l:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-3 xs:gap-4 sm:gap-5 md:gap-6 items-stretch"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ staggerChildren: 0.1, delayChildren: 0.2 }}
            >
              {products.map((product, index) => (
                <motion.div
                  key={`${product['product-id'] || product['product-title']}-${index}`}
                  className="cursor-pointer h-full"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5 }}
                >
                  <ProductCard
                    product={product}
                    onAddToCart={handleAddToCart}
                    onAddToWishlist={onAddToWishlist}
                    isFavorite={favorites.some((fav) =>
                      fav['product-id'] === product['product-id'] ||
                      fav['product-title'] === product['product-title']
                    )}
                    onOpenDetails={onOpenDetails}
                  />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.section>
      )}
      {/* Trust Indicators Section */}
      <motion.section
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.8 }}
        className="py-8 md:py-16 bg-gradient-to-r from-white via-gray-50 to-white border-y border-gray-100 relative overflow-hidden"
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23000000' fill-opacity='0.1'%3E%3Cpath d='M20 20c0-5.5-4.5-10-10-10s-10 4.5-10 10 4.5 10 10 10 10-4.5 10-10zm10 0c0-5.5-4.5-10-10-10s-10 4.5-10 10 4.5 10 10 10 10-4.5 10-10z'/%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: '40px 40px'
          }}></div>
        </div>
        <div className="max-w-7xl 2xl:max-w-full 3xl:max-w-[2500px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-3 xs:gap-4 md:gap-8">

            {/* Premium Quality */}
            <div className="relative text-center group animate-fade-in-up p-4 sm:p-5 rounded-2xl transition-all duration-300 bg-gradient-to-br from-white/80 to-white/40 backdrop-blur-md border border-gray-100 hover:border-primary-200 hover:from-white hover:to-primary-50/30 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-500/10 overflow-hidden">
              {/* Decorative background blob */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-primary-100/50 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>

              <div className="relative z-10 w-12 h-12 xs:w-14 xs:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg shadow-primary-500/30 ring-4 ring-white/80 group-hover:ring-primary-100">
                <Shield className="w-6 h-6 xs:w-7 xs:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-white" />
              </div>
              <h3 className="relative z-10 text-sm sm:text-lg lg:text-xl font-bold text-gray-900 mb-1 group-hover:text-primary-700 transition-colors">Premium Quality</h3>
              <p className="relative z-10 text-[10px] sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Certified electrical products</p>
            </div>

            {/* Fast Delivery */}
            <div className="relative text-center group animate-fade-in-up delay-100 p-4 sm:p-5 rounded-2xl transition-all duration-300 bg-gradient-to-br from-white/80 to-white/40 backdrop-blur-md border border-gray-100 hover:border-green-200 hover:from-white hover:to-green-50/30 hover:-translate-y-1 hover:shadow-xl hover:shadow-green-500/10 overflow-hidden">
              {/* Decorative background blob */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-green-100/50 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>

              <div className="relative z-10 w-12 h-12 xs:w-14 xs:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg shadow-green-500/30 ring-4 ring-white/80 group-hover:ring-green-100">
                <Truck className="w-6 h-6 xs:w-7 xs:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-white" />
              </div>
              <h3 className="relative z-10 text-sm sm:text-lg lg:text-xl font-bold text-gray-900 mb-1 group-hover:text-green-700 transition-colors">Fast Delivery</h3>
              <p className="relative z-10 text-[10px] sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Quick shipping across India</p>
            </div>

            {/* Secure Payment */}
            <div className="relative text-center group animate-fade-in-up delay-200 p-4 sm:p-5 rounded-2xl transition-all duration-300 bg-gradient-to-br from-white/80 to-white/40 backdrop-blur-md border border-gray-100 hover:border-purple-200 hover:from-white hover:to-purple-50/30 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/10 overflow-hidden">
              {/* Decorative background blob */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-purple-100/50 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>

              <div className="relative z-10 w-12 h-12 xs:w-14 xs:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg shadow-purple-500/30 ring-4 ring-white/80 group-hover:ring-purple-100">
                <svg className="w-6 h-6 xs:w-7 xs:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="relative z-10 text-sm sm:text-lg lg:text-xl font-bold text-gray-900 mb-1 group-hover:text-purple-700 transition-colors">Secure Payment</h3>
              <p className="relative z-10 text-[10px] sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Safe and encrypted payment</p>
            </div>

            {/* 24/7 Support */}
            <div className="relative text-center group animate-fade-in-up delay-300 p-4 sm:p-5 rounded-2xl transition-all duration-300 bg-gradient-to-br from-white/80 to-white/40 backdrop-blur-md border border-gray-100 hover:border-orange-200 hover:from-white hover:to-orange-50/30 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/10 overflow-hidden">
              {/* Decorative background blob */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-orange-100/50 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>

              <div className="relative z-10 w-12 h-12 xs:w-14 xs:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg shadow-orange-500/30 ring-4 ring-white/80 group-hover:ring-orange-100">
                <Headphones className="w-6 h-6 xs:w-7 xs:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-white" />
              </div>
              <h3 className="relative z-10 text-sm sm:text-lg lg:text-xl font-bold text-gray-900 mb-1 group-hover:text-orange-700 transition-colors">24/7 Support</h3>
              <p className="relative z-10 text-[10px] sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Round-the-clock assistance</p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Floating "BACK TO TOP" Button */}
      {/* Floating "BACK TO TOP" Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-6 z-50 bg-primary-600 hover:bg-primary-700 text-white p-3 rounded-full shadow-lg transition-all duration-500 ease-in-out hover:scale-110 active:scale-95 flex items-center justify-center transform ${showScrollTop ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-20 opacity-0 pointer-events-none'
          }`}
        aria-label="Scroll to top"
      >
        <ArrowUp size={24} />
      </button>
    </div>
  );
};

export default Home;