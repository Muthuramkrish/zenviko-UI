import React, { useState, useEffect } from 'react';
import {
    Star,
    Search,
    Filter,
    MessageSquare,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Package,
    X,
    RefreshCw,
    MessageCircle,
    Send,
    Check,
    Clock,
    Download,
    Sparkles,
    Zap
} from 'lucide-react';
import StarRating from '../components/StarRating';
import * as reviewApi from '../api/reviewApi';
import { createLog } from "../api/logs.js";
import { useToast } from '../context/ToastContext';
import { fetchAllProducts } from '../api/product';
import Pagination from './Pagination';

const AUTO_REPLY_GREETINGS = [
    "This really means a lot to us — we’re so glad you had a great experience!",
    "Seeing your 5-star review genuinely made our day. Thank you for the support!",
    "We truly appreciate you taking a moment to share this — it helps more than you know.",
    "Your kind words mean a lot to our team. Thanks for sharing your experience.",
    "Reading your review gave us a big smile. Thanks for trusting us with your purchase.",
    "We’re really glad you chose us — and even happier that you had a good experience.",
    "So glad to hear you loved it — that’s exactly what we aim for!",
    "It’s awesome to know it worked out perfectly for you.",
    "Thanks a ton for the feedback — we’d love to serve you again anytime.",
    "We’re here whenever you need us again!",
    "Five stars — that means a lot to us. Thanks for the trust.",
    "We don’t take your support lightly. Thank you for choosing us.",
    "Your feedback helps us keep improving, so thank you for that.",
    "Reviews like yours push us to keep raising the bar.",
    "Thanks for the love — we’re so glad you’re happy with your purchase.",
    "It’s great to hear everything worked out just the way you expected.",
];

const AdminReviews = ({ onNavigateToProduct }) => {
    // State
    const [reviews, setReviews] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0 });
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
    const { success: toastSuccess, error: toastError } = useToast();

    // Reply State
    const [replyingTo, setReplyingTo] = useState(null);
    const [replyText, setReplyText] = useState("");
    const [submittingReply, setSubmittingReply] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isAutoReplying, setIsAutoReplying] = useState(false);

    // Filters
    const [filters, setFilters] = useState({
        search: '',
        rating: '',
        productId: '',
        category: '',
        subcategory: '',
        subSubcategory: ''
    });

    // Helper: Get Unique Values
    const getUniqueValues = (items, keyPath) => {
        const values = new Set();
        items.forEach(item => {
            const val = keyPath.split('.').reduce((obj, key) => obj?.[key], item);
            if (val) values.add(val);
        });
        return Array.from(values).sort();
    };

    // Derived State for Dropdowns
    const categories = getUniqueValues(products, 'anchor.category');

    const subcategories = filters.category
        ? getUniqueValues(products.filter(p => p.anchor?.category === filters.category), 'anchor.subcategory')
        : [];

    const subSubcategories = filters.subcategory
        ? getUniqueValues(products.filter(p => p.anchor?.subcategory === filters.subcategory), 'anchor.subSubcategory')
        : [];

    // Filtered Products List
    const filteredProducts = products.filter(p => {
        if (filters.category && p.anchor?.category !== filters.category) return false;
        if (filters.subcategory && p.anchor?.subcategory !== filters.subcategory) return false;
        if (filters.subSubcategory && p.anchor?.subSubcategory !== filters.subSubcategory) return false;
        return true;
    });

    // Fetch Products for Filter
    useEffect(() => {
        const loadProducts = async () => {
            try {
                const data = await fetchAllProducts();
                setProducts(data);
            } catch (err) {
                console.error("Failed to fetch products for filter", err);
            }
        };
        loadProducts();
    }, []);

    // Fetch Reviews
    const fetchReviews = async () => {
        setLoading(true);
        try {
            // Determine IDs to filter by if no specific product selected but hierarchy is active
            let productIds = '';
            if (!filters.productId && (filters.category || filters.subcategory)) {
                if (filteredProducts.length > 0 && filteredProducts.length < 100) {
                    productIds = filteredProducts.map(p => p['product-id'] || p._id).join(',');
                }
            }

            const params = {
                page: pagination.page,
                limit: pagination.limit,
                search: filters.search,
                productId: filters.productId,
                productIds
            };

            // Handle Review Filtering Logic
            if (filters.rating === 'high') {
                params.minRating = 4;
            } else if (filters.rating === 'low') {
                params.maxRating = 2; // 1 and 2 stars
            } else if (filters.rating) {
                params.rating = filters.rating; // Exact match
            }

            const res = await reviewApi.getAllReviews(params);
            if (res.success) {
                setReviews(res.data);
                setStats({ total: res.total });
                setPagination(prev => ({ ...prev, total: res.total }));
            }
        } catch (error) {
            console.error("Failed to fetch reviews", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, [pagination.page, filters, pagination.limit]);

    // Handlers
    const handleCategoryChange = (val) => {
        setFilters(prev => ({ ...prev, category: val, subcategory: '', subSubcategory: '', productId: '', page: 1 }));
    };

    const handleSubcategoryChange = (val) => {
        setFilters(prev => ({ ...prev, subcategory: val, subSubcategory: '', productId: '', page: 1 }));
    };

    const handleSubSubcategoryChange = (val) => {
        setFilters(prev => ({ ...prev, subSubcategory: val, productId: '', page: 1 }));
    };

    const handleReplySubmit = async (reviewId) => {
        if (!replyText.trim()) return;
        setSubmittingReply(true);
        try {
            const res = await reviewApi.replyToReview(reviewId, replyText);
            if (res.success) {
                toastSuccess("Reply submitted successfully!");
                // Update local state
                setReviews(prev => prev.map(r =>
                    r._id === reviewId ? { ...r, reply: { text: replyText, createdAt: new Date(), adminName: 'You' } } : r
                ));
                setReplyingTo(null);
                setReplyText("");
            }
        } catch (error) {
            console.error("Reply failed", error);
            toastError("Failed to submit reply.");
        } finally {
            setSubmittingReply(false);
        }
    };

    // Export to CSV
    const exportToCSV = async () => {
        try {
            setIsExporting(true);

            // Determine IDs to filter by if no specific product selected but hierarchy is active
            let productIds = '';
            if (!filters.productId && (filters.category || filters.subcategory)) {
                if (filteredProducts.length > 0 && filteredProducts.length < 100) {
                    productIds = filteredProducts.map(p => p['product-id'] || p._id).join(',');
                }
            }

            const params = {
                page: 1,
                limit: stats.total > 0 ? stats.total : 1000,
                search: filters.search,
                productId: filters.productId,
                productIds
            };

            // Handle Review Filtering Logic
            if (filters.rating === 'high') {
                params.minRating = 4;
            } else if (filters.rating === 'low') {
                params.maxRating = 2; // 1 and 2 stars
            } else if (filters.rating) {
                params.rating = filters.rating; // Exact match
            }

            const res = await reviewApi.getAllReviews(params);

            if (!res.success || !res.data) {
                throw new Error("Failed to fetch reviews for export");
            }

            const allReviews = res.data;

            if (allReviews.length === 0) {
                toastError("No reviews to export");
                setIsExporting(false);
                return;
            }

            const headers = [
                'Review ID',
                'Date',
                'Product',
                'Reviewer Name',
                'Reviewer Email',
                'Rating',
                'Comment',
                'Reply Status',
                'Reply Content'
            ];

            const rows = allReviews.map(r => {
                return [
                    r._id,
                    new Date(r.createdAt).toLocaleString('en-IN'),
                    r.productName || 'Unknown Product',
                    r.name,
                    r.email,
                    r.rating,
                    r.comment,
                    r.reply ? 'Replied' : 'Pending',
                    r.reply ? r.reply.text : ''
                ];
            });

            const csvContent = [
                headers.join(','),
                ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            ].join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `reviews_export_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            // Fetch public IP for logging
            let ipAddress = '';
            try {
                const ipRes = await fetch('https://api.ipify.org?format=json');
                const ipData = await ipRes.json();
                ipAddress = ipData.ip;
            } catch (e) {
                console.warn('Could not fetch public IP', e);
            }

            // Log the export action
            await createLog({
                action: 'files_downloaded',
                category: 'reviews',
                targetType: 'export',
                targetName: 'Reviews Export',
                ipAddress: ipAddress,
                details: {
                    file: a.download,
                    count: allReviews.length,
                    filters: {
                        rating: filters.rating,
                        search: filters.search
                    }
                }
            });

            toastSuccess("Reviews exported successfully");
        } catch (error) {
            console.error("Export failed", error);
            toastError("Failed to export reviews.");
        } finally {
            setIsExporting(false);
        }
    };

    // Auto Reply to 5-Star Reviews
    const handleAutoReply = async () => {
        const unrepliedHighRatedReviews = reviews.filter(
            r => r.rating === 5 && !r.reply
        );

        if (unrepliedHighRatedReviews.length === 0) {
            toastSuccess("No unreplied 5-star reviews found on this page.");
            return;
        }

        if (!window.confirm(`Found ${unrepliedHighRatedReviews.length} unreplied 5-star reviews. Reply to all automatically?`)) {
            return;
        }

        setIsAutoReplying(true);
        let successCount = 0;

        try {
            // Process sequentially to avoid overwhelming the server
            for (const review of unrepliedHighRatedReviews) {
                const randomGreeting = AUTO_REPLY_GREETINGS[Math.floor(Math.random() * AUTO_REPLY_GREETINGS.length)];

                try {
                    const res = await reviewApi.replyToReview(review._id, randomGreeting);
                    if (res.success) {
                        // Update local state for this review immediately
                        setReviews(prev => prev.map(r =>
                            r._id === review._id ? { ...r, reply: { text: randomGreeting, createdAt: new Date(), adminName: 'Auto Bot' } } : r
                        ));
                        successCount++;
                    }
                } catch (err) {
                    console.error(`Failed to auto-reply to review ${review._id}`, err);
                }
            }

            if (successCount > 0) {
                toastSuccess(`Successfully auto-replied to ${successCount} reviews!`);
            } else {
                toastError("Failed to send auto-replies.");
            }
        } catch (error) {
            console.error("Auto-reply process failed", error);
            toastError("An error occurred during auto-reply execution.");
        } finally {
            setIsAutoReplying(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in-up">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Review Management</h1>
                    <p className="text-gray-500 text-sm mt-1">Monitor and manage customer feedback</p>
                </div>

                <div className="flex items-center gap-3">
                    <span className="bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-xs font-bold border border-primary-100 flex items-center gap-2">
                        <MessageSquare size={14} />
                        {stats.total} Reviews
                    </span>

                    <button
                        onClick={handleAutoReply}
                        disabled={isAutoReplying || loading}
                        className="hidden sm:flex items-center gap-2 p-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:from-purple-600 hover:to-indigo-700 transition-all shadow-sm active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                        title="Auto-Reply to 5-Star Reviews"
                    >
                        {isAutoReplying ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Sparkles size={18} />
                        )}
                        <span className="hidden md:inline">{isAutoReplying ? 'Processing...' : 'Auto Reply 5★'}</span>
                    </button>

                    <button
                        onClick={fetchReviews}
                        className="p-2 bg-white border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all shadow-sm active:scale-95"
                        title="Refresh Reviews"
                    >
                        <RefreshCw size={18} />
                    </button>

                    <button
                        onClick={exportToCSV}
                        disabled={isExporting || reviews.length === 0}
                        className="hidden sm:flex items-center gap-2 p-2 bg-white border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                        title="Export Reviews"
                    >
                        <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                        <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export CSV'}</span>
                    </button>

                    {/* MOBILE Export */}
                    <button
                        onClick={exportToCSV}
                        disabled={isExporting || reviews.length === 0}
                        className="sm:hidden p-2 bg-white text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                    >
                        <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                    </button>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-4">

                {/* Top Row: Search & Category Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search reviews..."
                            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                            value={filters.search}
                            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                        />
                    </div>

                    {/* Category */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <select
                            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer"
                            value={filters.category}
                            onChange={(e) => handleCategoryChange(e.target.value)}
                        >
                            <option value="">All Categories</option>
                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>

                    {/* Subcategory */}
                    <select
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer disabled:opacity-50"
                        value={filters.subcategory}
                        onChange={(e) => handleSubcategoryChange(e.target.value)}
                        disabled={!filters.category}
                    >
                        <option value="">All Subcategories</option>
                        {subcategories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    {/* Sub-Subcategory */}
                    <select
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer disabled:opacity-50"
                        value={filters.subSubcategory}
                        onChange={(e) => handleSubSubcategoryChange(e.target.value)}
                        disabled={!filters.subcategory}
                    >
                        <option value="">All Sub-Subcategories</option>
                        {subSubcategories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                {/* Bottom Row: Product & Rating */}
                <div className="flex flex-col sm:flex-row items-center gap-4 border-t border-gray-100 pt-4">
                    {/* Product Filter */}
                    <div className="relative w-full sm:w-1/2 lg:w-96">
                        <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <select
                            className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none appearance-none cursor-pointer truncate"
                            value={filters.productId}
                            onChange={(e) => setFilters(prev => ({ ...prev, productId: e.target.value, page: 1 }))}
                        >
                            <option value="">All {filters.category ? 'Filtered' : ''} Products ({filteredProducts.length})</option>
                            {Array.from(new Map(filteredProducts.map(p => [p['product-id'] || p._id, p])).values()).map(p => {
                                const title = p['product-title'] || p.characteristics?.title || p.title || 'Unknown Product';
                                if (!p._id) return null;
                                return (
                                    <option key={p._id} value={p._id} title={title}>
                                        {title.length > 50 ? title.substring(0, 50) + '...' : title}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    {/* Rating Filter */}
                    <div className="relative w-full sm:w-48">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <select
                            className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none appearance-none cursor-pointer"
                            value={filters.rating}
                            onChange={(e) => setFilters(prev => ({ ...prev, rating: e.target.value, page: 1 }))}
                        >
                            <option value="">All Ratings</option>
                            <option value="high">High Ratings (4-5)</option>
                            <option value="low">Low Ratings (1-2)</option>
                            <option disabled>──────────</option>
                            <option value="5">5 Stars</option>
                            <option value="4">4 Stars</option>
                            <option value="3">3 Stars</option>
                            <option value="2">2 Stars</option>
                            <option value="1">1 Star</option>
                        </select>
                    </div>

                    {/* Clear Filters Button */}
                    {(filters.search || filters.rating || filters.productId || filters.category) && (
                        <button
                            onClick={() => setFilters({ search: '', rating: '', productId: '', category: '', subcategory: '', subSubcategory: '', page: 1 })}
                            className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-auto"
                            title="Clear Filters"
                        >
                            <div className="flex items-center gap-1 text-sm font-medium">
                                <X size={16} />
                                <span>Reset filters</span>
                            </div>
                        </button>
                    )}
                </div>
            </div>

            {/* Reviews List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center">
                        <Loader2 className="w-8 h-8 text-primary-500 animate-spin mx-auto mb-3" />
                        <p className="text-gray-500">Loading reviews...</p>
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="p-12 text-center">
                        <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500 font-medium">No reviews found matching your filters.</p>
                    </div>
                ) : (
                    <>
                        {/* Desktop Table View */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-xs tracking-wider">
                                    <tr>
                                        <th className="px-6 py-4 text-left">Reviewer</th>
                                        <th className="px-6 py-4 text-left">Rating</th>
                                        <th className="px-6 py-4 text-left w-1/3">Comment</th>
                                        <th className="px-6 py-4 text-left">Product</th>
                                        <th className="px-6 py-4 text-left">Date</th>
                                        <th className="px-6 py-4 text-center">Status</th>
                                        <th className="px-6 py-4 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {reviews.map((review) => (
                                        <tr key={review._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-xs shrink-0">
                                                        {review.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-gray-900 text-xs sm:text-sm truncate">{review.name}</p>
                                                        <p className="text-xs text-gray-500 truncate">{review.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-0.5">
                                                    <StarRating rating={review.rating} size={2.5} />
                                                    <span className="text-xs font-semibold text-gray-600">{review.rating} Stars</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-gray-600 text-xs sm:text-sm line-clamp-2" title={review.comment}>
                                                    {review.comment}
                                                </p>
                                                {review.reply && (
                                                    <div className="mt-2 text-xs bg-gray-50 p-2 rounded border border-gray-100">
                                                        <span className="font-bold text-gray-700">Reply:</span> {review.reply.text}
                                                    </div>
                                                )}
                                                {replyingTo === review._id && (
                                                    <div className="mt-3 animate-fade-in-up">
                                                        <textarea
                                                            value={replyText}
                                                            onChange={(e) => setReplyText(e.target.value)}
                                                            placeholder="Write reply..."
                                                            className="w-full text-xs p-2 border border-blue-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none mb-2"
                                                            rows={2}
                                                            autoFocus
                                                        />
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                onClick={() => setReplyingTo(null)}
                                                                className="text-xs px-2 py-1 text-gray-500 hover:bg-gray-100 rounded"
                                                            >
                                                                Cancel
                                                            </button>
                                                            <button
                                                                onClick={() => handleReplySubmit(review._id)}
                                                                disabled={!replyText.trim() || submittingReply}
                                                                className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                                            >
                                                                Reply
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div
                                                    onClick={() => {
                                                        const p = products.find(p => p._id === review.productId);
                                                        if (p && onNavigateToProduct) onNavigateToProduct(p);
                                                    }}
                                                    className="flex items-center gap-2 cursor-pointer group"
                                                >
                                                    <div className="w-8 h-8 rounded bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0">
                                                        <Package size={14} className="text-gray-400" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-medium text-gray-700 group-hover:text-primary-600 line-clamp-1 truncate max-w-[150px]">
                                                            {review.productName || 'Unknown Product'}
                                                        </p>
                                                        <p className="text-[10px] text-gray-400 group-hover:text-primary-500">ID: {review.productId?.substring(0, 8)}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-600">
                                                {new Date(review.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {review.reply ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-100">
                                                        <Check size={12} /> Replied
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                                        <Clock size={12} /> Pending
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {!review.reply && (
                                                    <button
                                                        onClick={() => {
                                                            if (replyingTo === review._id) {
                                                                setReplyingTo(null);
                                                                setReplyText("");
                                                            } else {
                                                                setReplyingTo(review._id);
                                                                setReplyText("");
                                                            }
                                                        }}
                                                        className={`p-2 rounded-lg transition-colors ${replyingTo === review._id ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'}`}
                                                        title="Reply"
                                                    >
                                                        <MessageCircle size={18} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View (lg:hidden) */}
                        <div className="lg:hidden divide-y divide-gray-100">
                            {reviews.map((review) => (
                                <div key={review._id} className="p-4 sm:p-6 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-start justify-between gap-4 mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold shrink-0">
                                                {review.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 text-sm">{review.name}</h4>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                        {review.reply ? (
                                            <span className="px-2 py-1 bg-green-50 text-green-600 rounded-lg text-xs font-bold border border-green-100 flex items-center gap-1">
                                                <Check size={12} /> Replied
                                            </span>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    if (replyingTo === review._id) {
                                                        setReplyingTo(null);
                                                        setReplyText("");
                                                    } else {
                                                        setReplyingTo(review._id);
                                                        setReplyText("");
                                                    }
                                                }}
                                                className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100 transition-colors"
                                            >
                                                <MessageCircle size={14} /> Reply
                                            </button>
                                        )}
                                    </div>

                                    <div className="mb-3">
                                        <div className="flex items-center gap-2 mb-2">
                                            <StarRating rating={review.rating} size={3} />
                                            <span className="text-xs font-bold text-gray-700">{review.rating.toFixed(1)}</span>
                                        </div>
                                        <p className="text-gray-700 text-sm leading-relaxed bg-gray-50/50 p-2 rounded-lg border border-gray-100/50">
                                            "{review.comment}"
                                        </p>
                                    </div>

                                    {review.reply && (
                                        <div className="mb-3 ml-4 pl-3 border-l-2 border-primary-200">
                                            <div className="text-xs font-bold text-primary-700 mb-1">Reply from {review.reply.adminName || 'Admin'}</div>
                                            <p className="text-xs text-gray-600">{review.reply.text}</p>
                                        </div>
                                    )}

                                    {replyingTo === review._id && (
                                        <div className="mt-3 bg-white border border-blue-100 rounded-lg p-3 shadow-sm animate-fade-in-up ring-2 ring-blue-500/20">
                                            <textarea
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                                placeholder="Write your reply to the customer..."
                                                className="w-full text-sm p-2 border border-gray-200 rounded-md focus:ring-0 focus:border-transparent outline-none mb-2"
                                                rows={3}
                                                autoFocus
                                            />
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => setReplyingTo(null)}
                                                    className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-md"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => handleReplySubmit(review._id)}
                                                    disabled={submittingReply || !replyText.trim()}
                                                    className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                                                >
                                                    {submittingReply ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                                                    Send
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div
                                        onClick={() => {
                                            const p = products.find(p => p._id === review.productId);
                                            if (p && onNavigateToProduct) onNavigateToProduct(p);
                                        }}
                                        className="flex items-center gap-2 text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100 hover:text-primary-600 cursor-pointer transition-colors"
                                    >
                                        <Package size={14} />
                                        <span className="truncate max-w-[200px] font-medium">
                                            {review.productName || 'Unknown Product'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {/* Pagination */}
                <div className="p-4 border-t border-gray-200">
                    <Pagination
                        currentPage={pagination.page}
                        totalPages={Math.ceil(pagination.total / pagination.limit)}
                        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                    />
                </div>
            </div>

        </div >
    );
};

export default AdminReviews;