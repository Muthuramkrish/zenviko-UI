import React from "react";
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable Pagination Component
 * 
 * @param {number} currentPage - Current active page (1-indexed)
 * @param {number} totalPages - Total number of pages
 * @param {function} onPageChange - Callback when page changes
 * @param {number} maxVisible - Maximum number of page buttons to show on desktop (default: 5)
 * @param {number} maxVisibleMobile - Maximum number of page buttons to show on mobile (default: 3)
 * @param {string} className - Additional CSS classes for the container
 * @param {string} scrollTarget - CSS selector for scroll target (default: scrolls to window top)
 */
const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  maxVisible = 5,
  maxVisibleMobile = 3,
  className = '',
  scrollTarget = null
}) => {
  // Don't render if there's only one page or no pages
  if (totalPages <= 1) return null;

  // Detect screen size for responsive behavior
  const [isMobile, setIsMobile] = React.useState(typeof window !== 'undefined' && window.innerWidth < 640);

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const effectiveMaxVisible = isMobile ? maxVisibleMobile : maxVisible;

  const getPageNumbers = () => {
    const pages = [];

    if (totalPages <= effectiveMaxVisible) {
      // Show all pages if total is less than max visible
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Smart pagination logic based on screen size
      if (isMobile) {
        // Mobile: Show only 3 pages max
        if (currentPage <= 2) {
          // Near the start
          for (let i = 1; i <= 2; i++) pages.push(i);
          pages.push('...');
          pages.push(totalPages);
        } else if (currentPage >= totalPages - 1) {
          // Near the end
          pages.push(1);
          pages.push('...');
          for (let i = totalPages - 1; i <= totalPages; i++) pages.push(i);
        } else {
          // In the middle - show current page only
          pages.push(1);
          pages.push('...');
          pages.push(currentPage);
          pages.push('...');
          pages.push(totalPages);
        }
      } else {
        // Desktop: Show 5 pages max (original logic)
        if (currentPage <= 3) {
          // Near the start
          for (let i = 1; i <= 4; i++) pages.push(i);
          pages.push('...');
          pages.push(totalPages);
        } else if (currentPage >= totalPages - 2) {
          // Near the end
          pages.push(1);
          pages.push('...');
          for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
        } else {
          // In the middle
          pages.push(1);
          pages.push('...');
          pages.push(currentPage - 1);
          pages.push(currentPage);
          pages.push(currentPage + 1);
          pages.push('...');
          pages.push(totalPages);
        }
      }
    }

    return pages;
  };

  const scrollToTop = () => {
    try {
      // If a specific scroll target is provided, scroll to it
      if (scrollTarget) {
        const element = document.querySelector(scrollTarget);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }

      // Try scrolling the main content area
      const mainContent = document.querySelector('main') ||
        document.querySelector('[role="main"]') ||
        document.querySelector('.main-content');

      if (mainContent) {
        mainContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        // Fallback to window scroll
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: 'smooth'
        });
      }

      // Also try to scroll any parent scrollable container
      const scrollableParent = findScrollableParent(document.activeElement);
      if (scrollableParent && scrollableParent !== document.documentElement) {
        scrollableParent.scrollTop = 0;
      }
    } catch (error) {
      // Fallback to instant scroll if smooth scroll fails
      // console.warn('Smooth scroll failed, using instant scroll:', error);
      window.scrollTo(0, 0);
    }
  };

  // Helper function to find scrollable parent
  const findScrollableParent = (element) => {
    if (!element || element === document.body) {
      return document.documentElement;
    }

    const { overflow, overflowY } = window.getComputedStyle(element);
    const isScrollable = /(auto|scroll)/.test(overflow + overflowY);

    if (isScrollable && element.scrollHeight > element.clientHeight) {
      return element;
    }

    return findScrollableParent(element.parentElement);
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
      // Small delay to ensure state update before scrolling
      setTimeout(scrollToTop, 50);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
      // Small delay to ensure state update before scrolling
      setTimeout(scrollToTop, 50);
    }
  };

  const handlePageClick = (page) => {
    if (typeof page === 'number' && page !== currentPage) {
      onPageChange(page);
      // Small delay to ensure state update before scrolling
      setTimeout(scrollToTop, 50);
    }
  };

  return (
    <div className={`flex flex-wrap items-center justify-center gap-1 sm:gap-2 ${className}`}>
      {/* Previous Button */}
      <button
        onClick={handlePrevious}
        disabled={currentPage === 1}
        className={`flex items-center justify-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex-shrink-0 ${currentPage === 1
          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
          : 'bg-white border border-slate-200 text-slate-600 hover:text-primary-600 hover:border-primary-200 hover:bg-primary-50 hover:shadow-md active:scale-95'
          }`}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} className="sm:w-[18px] sm:h-[18px]" />
        <span className="hidden sm:inline">Prev</span>
      </button>

      {/* Page Numbers */}
      <div className="flex items-center gap-1 flex-shrink-0 px-1 sm:px-2">
        {getPageNumbers().map((page, index) => (
          page === '...' ? (
            <span
              key={`ellipsis-${index}`}
              className="px-1 sm:px-2 font-bold text-slate-400 select-none text-xs sm:text-sm"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={page}
              onClick={() => handlePageClick(page)}
              className={`min-w-[32px] h-[32px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center rounded-xl text-xs sm:text-sm font-bold transition-all ${currentPage === page
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30 ring-2 ring-primary-100 scale-105'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-primary-200 hover:text-primary-600 hover:shadow-md active:scale-95'
                }`}
              aria-label={`Page ${page}`}
              aria-current={currentPage === page ? 'page' : undefined}
            >
              {page}
            </button>
          )
        ))}
      </div>

      {/* Next Button */}
      <button
        onClick={handleNext}
        disabled={currentPage === totalPages}
        className={`flex items-center justify-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex-shrink-0 ${currentPage === totalPages
          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
          : 'bg-white border border-slate-200 text-slate-600 hover:text-primary-600 hover:border-primary-200 hover:bg-primary-50 hover:shadow-md active:scale-95'
          }`}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight size={16} className="sm:w-[18px] sm:h-[18px]" />
      </button>
    </div>
  );
};

export default Pagination;