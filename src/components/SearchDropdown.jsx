import React from "react";
import { Search, ArrowRight, Folder, Package, ChevronRight, Tag } from "lucide-react";

const SearchDropdown = ({
    results = [],
    suggestions = [], // New prop from backend 
    categoryCounts = {},
    categories = [],
    brands = [],
    query = "",
    onProductClick,
    onCategoryClick,
    onBrandClick,
    onSearchTermClick,
    onViewAllClick,
    isLoading = false
}) => {
    if (!query) return null;

    // prioritization: Use backend suggestions if available, otherwise fallback
    const suggestedTerms = suggestions.length > 0
        ? suggestions
        : results.slice(0, 4).map(p => ({
            term: p.characteristics?.title,
            collection: p.anchor?.subcategory || p.anchor?.category
        })).filter(item => item.term);

    // Limit products for display
    const displayProducts = results.slice(0, 5);

    // Auto-complete term for "In Category" display
    const bestMatchObj = suggestions.length > 0
        ? suggestions.find(s => (s.term || s).toLowerCase().startsWith(query.toLowerCase()))
        : null;

    const bestMatchTerm = bestMatchObj ? (bestMatchObj.term || bestMatchObj) : query;

    // Helper to format: Capitalize first letter
    const formatTerm = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const displayTerm = formatTerm(bestMatchTerm);

    return (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50 max-h-[80vh] overflow-y-auto">
            {isLoading ? (
                <div className="p-4 text-center text-gray-500 text-sm">Loading suggestions...</div>
            ) : (results.length === 0 && categories.length === 0 && brands.length === 0) ? (
                <div className="p-4 text-center text-gray-500 text-sm">No results found for "{query}"</div>
            ) : (
                <div className="flex flex-col md:flex-row">
                    {/* Left Side: Suggestions & Categories */}
                    <div className="w-full md:w-1/3 bg-gray-50/50 p-2 md:p-3 border-b md:border-b-0 md:border-r border-gray-100">
                        {/* Suggested Searches */}
                        {suggestedTerms.length > 0 && (
                            <div className="mb-4">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-2">Suggested Searches</h3>
                                <ul className="space-y-1">
                                    {suggestedTerms.map((item, idx) => {
                                        const term = typeof item === 'object' ? item.term : item;
                                        const collection = typeof item === 'object' ? item.collection : null;

                                        // Highlight match logic
                                        const highlightMatch = (text, query) => {
                                            if (!query || !text) return text;
                                            // Escape special regex characters in the query
                                            const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                                            const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));
                                            return parts.map((part, i) =>
                                                part.toLowerCase() === query.toLowerCase()
                                                    ? <strong key={i} className="font-semibold text-gray-900">{part}</strong>
                                                    : <span key={i} className="text-gray-600">{part}</span>
                                            );
                                        };

                                        return (
                                            <li key={idx}>
                                                <button
                                                    onClick={() => onSearchTermClick && onSearchTermClick(term)}
                                                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg flex items-center gap-3 group transition-all duration-200"
                                                >
                                                    <Search size={16} className="text-gray-400 group-hover:text-primary-600 shrink-0" />
                                                    <div className="flex flex-col flex-1 min-w-0">
                                                        <span className="truncate">
                                                            {highlightMatch(term, query)}
                                                        </span>
                                                        {collection && (
                                                            <span className="text-xs text-gray-400 font-medium truncate">
                                                                in {collection}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {/* Categories (Scoped Search) */}
                        {(Object.keys(categoryCounts).length > 0 || categories.length > 0) && (
                            <div className="mb-4">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-2">IN CATEGORIES</h3>
                                <ul className="space-y-1">
                                    {(Object.keys(categoryCounts).length > 0 ? Object.keys(categoryCounts) : categories.map(c => c.name)).slice(0, 5).map((catName, idx) => (
                                        <li key={idx}>
                                            <button
                                                onClick={() => onCategoryClick && onCategoryClick({ name: catName, term: displayTerm })}
                                                className="w-full text-left px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 rounded-md flex items-center justify-between group transition-colors"
                                            >
                                                <span className="flex items-center gap-2 truncate">
                                                    <Folder size={14} className="text-gray-400 group-hover:text-primary-500" />
                                                    <span className="truncate">
                                                        <span className="font-bold text-gray-900">{displayTerm}</span> in {catName}
                                                    </span>
                                                </span>
                                                <ChevronRight size={14} className="text-gray-300 group-hover:text-primary-500" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Brands (Scoped Search) */}
                        {brands.length > 0 && (
                            <div>
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-2">IN BRANDS</h3>
                                <ul className="space-y-1">
                                    {brands.map((brand, idx) => (
                                        <li key={idx}>
                                            <button
                                                onClick={() => onBrandClick && onBrandClick(brand)}
                                                className="w-full text-left px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 rounded-md flex items-center justify-between group transition-colors"
                                            >
                                                <span className="flex items-center gap-2 truncate">
                                                    <Tag size={14} className="text-gray-400 group-hover:text-primary-500" />
                                                    <span className="truncate">
                                                        <span className="font-bold text-gray-900">{displayTerm}</span> in {brand.name}
                                                    </span>
                                                </span>
                                                <ChevronRight size={14} className="text-gray-300 group-hover:text-primary-500" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Right Side: Products */}
                    <div className="w-full md:w-2/3 p-2 md:p-4">
                        <div className="flex items-center justify-between mb-3 px-2">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Top Products</h3>
                            <span className="text-xs text-primary-600 font-medium">{results.length} results</span>
                        </div>

                        <ul className="space-y-2">
                            {displayProducts.map((product) => (
                                <li key={product._id || product.id}>
                                    <button
                                        onClick={() => onProductClick && onProductClick(product)}
                                        className="w-full text-left p-2 hover:bg-gray-50 rounded-lg flex items-start gap-3 transition-colors border border-transparent hover:border-gray-100 group"
                                    >
                                        {/* Product Image */}
                                        <div className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0 bg-white rounded-md border border-gray-200 p-1 flex items-center justify-center">
                                            {product.characteristics?.images?.primary?.[0] ? (
                                                <img
                                                    src={product.characteristics.images.primary[0]}
                                                    alt={product.characteristics.title}
                                                    className="w-full h-full object-contain"
                                                />
                                            ) : (
                                                <Package size={24} className="text-gray-300" />
                                            )}
                                        </div>

                                        {/* Product Info */}
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
                                                {product.characteristics?.title}
                                            </h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                {product.identifiers?.mpn ? (
                                                    <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                                                        {product.identifiers.mpn}
                                                    </span>
                                                ) : null}
                                                {product.anchor?.brand && (
                                                    <span className="text-xs text-gray-500">
                                                        {product.anchor.brand}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>

                        {results.length > 5 && (
                            <div className="mt-3 text-center border-t border-gray-100 pt-3">
                                <button
                                    onClick={() => {
                                        if (onViewAllClick) {
                                            onViewAllClick(query);
                                        } else if (onSearchTermClick) {
                                            onSearchTermClick(query);
                                        }
                                    }}
                                    className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center justify-center gap-1"
                                >
                                    View all {results.length} results <ArrowRight size={12} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchDropdown;
