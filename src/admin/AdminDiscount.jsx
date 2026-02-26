import React, { useState, useEffect, useMemo } from 'react';
import {
    Search,
    CheckCircle,
    Tag,
    Percent,
    Plus,
    Trash2,
    Save,
    Filter,
    CheckSquare,
    Square,
    Info,
    X,
    XCircle,
    Layers,
    BarChart3,
    Zap,
    RotateCcw,
    RefreshCw
} from 'lucide-react';
import { getAllProducts, applyBulkDiscount, updateProduct } from '../api/admin';
import { useToast } from '../context/ToastContext';
import Pagination from './Pagination';

const ProductDiscountDetailsModal = ({ product, onClose, onUpdate }) => {
    if (!product) return null;

    const { success, error } = useToast();
    const [isUpdating, setIsUpdating] = useState(false);

    const isBaseActive = product.pricing?.discounts?.some(d => d.type === 'percentage' && d.isActive);
    const baseDiscount = product.pricing?.discounts?.find(d => d.type === 'percentage' && d.isActive)?.value || 0;
    const tiers = product.inventory?.bulkQuantityTiers || [];
    const label = product.marketing?.promotionText || 'None';

    const handleToggleBaseDiscount = async () => {
        setIsUpdating(true);
        try {
            const updatedDiscounts = (product.pricing?.discounts || []).map(d =>
                d.type === 'percentage' ? { ...d, isActive: !isBaseActive } : d
            );

            await updateProduct(product._id, {
                pricing: { ...product.pricing, discounts: updatedDiscounts }
            }, product.collection);

            success(`Base discount ${!isBaseActive ? 'activated' : 'deactivated'}`);
            if (onUpdate) onUpdate();
        } catch (err) {
            console.error(err);
            error("Failed to update base discount status");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleToggleTier = async (index) => {
        setIsUpdating(true);
        try {
            const currentTier = tiers[index];
            const newStatus = currentTier.isActive === false ? true : false; // Default to true if undefined

            const updatedTiers = [...tiers];
            updatedTiers[index] = { ...currentTier, isActive: newStatus };

            await updateProduct(product._id, {
                inventory: { ...product.inventory, bulkQuantityTiers: updatedTiers }
            }, product.collection);

            success(`Tier ${newStatus ? 'activated' : 'deactivated'}`);
            if (onUpdate) onUpdate();
        } catch (err) {
            console.error(err);
            error("Failed to update tier status");
        } finally {
            setIsUpdating(false);
        }
    };

    const StatusToggle = ({ active, onToggle, disabled }) => (
        <button
            onClick={onToggle}
            disabled={disabled}
            className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all ${active
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
        >
            <div className={`w-7 h-4 rounded-full relative transition-colors ${active ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${active ? 'translate-x-[14px]' : 'translate-x-0.5'}`}></div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">
                {active ? 'Active' : 'Inactive'}
            </span>
        </button>
    );

    return (
        <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4" onClick={onClose}>
            <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-white/20" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
                    <div className="flex justify-between items-start gap-3 relative z-10">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-xl sm:text-2xl text-white font-bold flex items-center gap-2">
                                <Info className="w-6 h-6 text-primary-400" />
                                Discount Details
                            </h3>
                            <p className="text-slate-300 text-sm truncate flex items-center gap-2 mt-1">
                                MPN: {product.identifiers?.mpn || 'N/A'}
                            </p>
                        </div>

                        <button onClick={onClose} className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition">
                            <XCircle size={26} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="p-3 xs:p-5 bg-gray-50 space-y-4 xs:space-y-6 overflow-y-auto flex-1 custom-scrollbar">

                    {/* Product Info */}
                    <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
                        <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                            <Tag className="w-5 h-5 text-primary-600" />
                            Product Information
                        </h4>
                        <div className="flex gap-4 items-start">
                            <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 flex-shrink-0 overflow-hidden">
                                {product.characteristics?.images?.primary?.[0] ?
                                    <img src={product.characteristics.images.primary[0]} className="w-full h-full object-cover" alt="" /> :
                                    <div className="w-full h-full flex items-center justify-center text-slate-300"><Layers size={24} /></div>
                                }
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 leading-tight text-lg">{product.characteristics?.title}</h4>
                                <p className="text-sm font-medium text-slate-500 mt-1">
                                    Base Price: <span className="text-slate-900 font-bold">₹{product.pricing?.basePrice?.toLocaleString()}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Active Promotions */}
                    <div className={`bg-white rounded-lg p-4 shadow-sm border border-slate-100 transition-opacity ${!isBaseActive ? 'opacity-75' : ''}`}>
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                                <Percent className="w-5 h-5 text-primary-600" />
                                Active Promotions
                            </h4>
                            <StatusToggle
                                active={isBaseActive}
                                onToggle={handleToggleBaseDiscount}
                                disabled={isUpdating}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Label */}
                            <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
                                <span className="text-xs font-bold text-purple-600 uppercase tracking-widest block mb-1">Promotion Label</span>
                                <div className="font-bold text-slate-900 flex items-center gap-2">
                                    <Tag size={16} className="text-purple-500" />
                                    {label}
                                </div>
                            </div>

                            {/* Base Discount */}
                            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">Base Discount</span>
                                <div className="font-bold text-slate-900 flex items-center gap-2">
                                    <Percent size={16} className="text-emerald-500" />
                                    {baseDiscount > 0 ? (
                                        <span>{baseDiscount}% Flat Off {!isBaseActive && <span className="text-xs text-slate-400 font-normal ml-1">(Inactive)</span>}</span>
                                    ) : 'No base discount'}
                                </div>
                                {baseDiscount > 0 && isBaseActive && (
                                    <div className="text-xs text-emerald-700 mt-1 font-medium bg-white/50 inline-block px-2 py-0.5 rounded">
                                        Price: ₹{(product.pricing?.basePrice * (1 - baseDiscount / 100)).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bulk Tiers */}
                    <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                                <Layers className="w-5 h-5 text-primary-600" />
                                Bulk Quantity Tiers
                            </h4>
                        </div>

                        {tiers.length > 0 ? (
                            <div className="space-y-2">
                                {tiers.map((t, i) => {
                                    const tierActive = t.isActive !== false;
                                    return (
                                        <div key={i} className={`flex justify-between items-center text-sm bg-slate-50 p-3 rounded-lg border transition-all ${tierActive ? 'border-slate-200' : 'border-slate-100 opacity-60'}`}>
                                            <div className="flex flex-col">
                                                <span className="text-slate-600 font-medium">Buy <span className="font-bold text-slate-900">{t.minQuantity}-{t.maxQuantity}</span> units</span>
                                                <span className={`font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 w-fit mt-1 ${!tierActive ? 'grayscale' : ''}`}>{t.discountPercentage}% Off</span>
                                            </div>

                                            <button
                                                onClick={() => handleToggleTier(i)}
                                                disabled={isUpdating}
                                                className={`ml-3 relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${tierActive ? 'bg-primary-600' : 'bg-slate-200'}`}
                                            >
                                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${tierActive ? 'translate-x-6' : 'translate-x-1'}`} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-400 italic text-sm border-2 border-dashed border-slate-100 rounded-xl bg-slate-50">
                                No bulk tiers configured
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

// KPI Card Component - Premium Report Style (Reduced Size)
const KPICard = ({ title, value, icon: Icon, color = "primary", trend, trendValue, subtitle }) => {
    const colorStyles = {
        primary: {
            bg: "bg-primary-50", text: "text-primary-600", iconBg: "bg-primary-100",
            trendBg: "bg-primary-50", trendText: "text-primary-700", ring: "ring-primary-100"
        },
        blue: {
            bg: "bg-blue-50", text: "text-blue-600", iconBg: "bg-blue-100",
            trendBg: "bg-blue-50", trendText: "text-blue-700", ring: "ring-blue-100"
        },
        emerald: {
            bg: "bg-emerald-50", text: "text-emerald-600", iconBg: "bg-emerald-100",
            trendBg: "bg-emerald-50", trendText: "text-emerald-700", ring: "ring-emerald-100"
        },
        amber: {
            bg: "bg-amber-50", text: "text-amber-600", iconBg: "bg-amber-100",
            trendBg: "bg-amber-50", trendText: "text-amber-700", ring: "ring-amber-100"
        },
        violet: {
            bg: "bg-violet-50", text: "text-violet-600", iconBg: "bg-violet-100",
            trendBg: "bg-violet-50", trendText: "text-violet-700", ring: "ring-violet-100"
        },
        purple: {
            bg: "bg-purple-50", text: "text-purple-600", iconBg: "bg-purple-100",
            trendBg: "bg-purple-50", trendText: "text-purple-700", ring: "ring-purple-100"
        },
        orange: {
            bg: "bg-orange-50", text: "text-orange-600", iconBg: "bg-orange-100",
            trendBg: "bg-orange-50", trendText: "text-orange-700", ring: "ring-orange-100"
        },
        pink: {
            bg: "bg-pink-50", text: "text-pink-600", iconBg: "bg-pink-100",
            trendBg: "bg-pink-50", trendText: "text-pink-700", ring: "ring-pink-100"
        },
        teal: {
            bg: "bg-teal-50", text: "text-teal-600", iconBg: "bg-teal-100",
            trendBg: "bg-teal-50", trendText: "text-teal-700", ring: "ring-teal-100"
        },
        gray: { // Fallback/Auth
            bg: "bg-slate-50", text: "text-slate-600", iconBg: "bg-slate-100",
            trendBg: "bg-slate-50", trendText: "text-slate-700", ring: "ring-slate-100"
        }
    };

    const styles = colorStyles[color] || colorStyles.primary;

    return (
        <div className="bg-white rounded-lg shadow-xl shadow-slate-200/40 border border-slate-100 p-3 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className={`absolute top-0 right-0 w-16 h-16 ${styles.bg} rounded-full -mr-4 -mt-4 transition-transform group-hover:scale-110`}></div>
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-2">
                    <div className={`p-2 ${styles.iconBg} ${styles.text} rounded-lg`}>
                        <Icon size={18} />
                    </div>
                    {trend && (
                        <span className={`flex items-center gap-1 text-[10px] font-bold ${styles.trendText} ${styles.trendBg} px-1.5 py-0.5 rounded-md`}>
                            {trendValue} {trend}
                        </span>
                    )}
                </div>
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-0.5">{title}</p>
                <h3 className="text-lg sm:text-xl font-black text-slate-800">
                    {value}
                </h3>
                {subtitle && (
                    <p className="text-[10px] text-slate-400 mt-1 font-medium flex items-center gap-1">
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
    );
};

const AdminDiscount = () => {
    const { success, error } = useToast();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // View Modal State
    const [viewingProduct, setViewingProduct] = useState(null);

    // Filters
    const [filterCategory, setFilterCategory] = useState('');
    const [filterSubcategory, setFilterSubcategory] = useState('');
    const [filterSubSubcategory, setFilterSubSubcategory] = useState('');
    const [filterStatus, setFilterStatus] = useState('all'); // all, discounted, none
    const [searchTerm, setSearchTerm] = useState('');
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    // Selection
    const [selectedProductIds, setSelectedProductIds] = useState(new Set());

    // Discount Form Mode
    const [activeTab, setActiveTab] = useState('apply'); // 'apply' or 'clear'

    // Discount Form Data
    const [discountLabel, setDiscountLabel] = useState('');
    const [baseDiscount, setBaseDiscount] = useState('');
    const [discountTiers, setDiscountTiers] = useState([{ min: '5', max: '', percentage: '' }]);

    // Load Products
    useEffect(() => {
        loadProducts();
    }, []);

    // Sync viewingProduct with updated products list
    useEffect(() => {
        if (viewingProduct) {
            const updated = products.find(p => p._id === viewingProduct._id);
            if (updated && JSON.stringify(updated) !== JSON.stringify(viewingProduct)) {
                setViewingProduct(updated);
            }
        }
    }, [products]);

    const loadProducts = async () => {
        try {
            setLoading(true);
            const res = await getAllProducts();
            // Filter out users/system collections and discontinued products
            const validProducts = (res.data || []).filter(p => p.collection !== 'users' && p.status !== 'discontinued');
            setProducts(validProducts);
        } catch (err) {
            error("Failed to load products: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    // Filter Logic
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            // Search
            const textMatch = !searchTerm ||
                p.characteristics?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.identifiers?.sku?.toLowerCase().includes(searchTerm.toLowerCase());

            // Category Filters
            const catMatch = !filterCategory || p.anchor?.category === filterCategory;
            const subMatch = !filterSubcategory || p.anchor?.subcategory === filterSubcategory;
            const subSubMatch = !filterSubSubcategory || p.anchor?.subSubcategory === filterSubSubcategory;

            // Status Filter
            const hasDiscount = (p.pricing?.discounts?.find(d => d.type === 'percentage' && d.isActive)?.value > 0) ||
                (p.inventory?.bulkQuantityTiers?.length > 0) ||
                (p.marketing?.promotionText);

            let statusMatch = true;
            if (filterStatus === 'discounted') statusMatch = hasDiscount;
            if (filterStatus === 'none') statusMatch = !hasDiscount;

            return textMatch && catMatch && subMatch && subSubMatch && statusMatch;
        });
    }, [products, searchTerm, filterCategory, filterSubcategory, filterSubSubcategory, filterStatus]);

    // Reset page on filter change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterCategory, filterSubcategory, filterSubSubcategory, filterStatus]);

    // Pagination Logic
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const paginatedProducts = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredProducts.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredProducts, currentPage, itemsPerPage]);

    // Derived Options for Dropdowns
    const categories = useMemo(() => [...new Set(products.map(p => p.anchor?.category).filter(Boolean))].sort(), [products]);

    const subcategories = useMemo(() => {
        if (!filterCategory) return [];
        return [...new Set(products
            .filter(p => p.anchor?.category === filterCategory)
            .map(p => p.anchor?.subcategory)
            .filter(Boolean)
        )].sort();
    }, [products, filterCategory]);

    const subSubcategories = useMemo(() => {
        if (!filterSubcategory) return [];
        return [...new Set(products
            .filter(p => p.anchor?.subcategory === filterSubcategory)
            .map(p => p.anchor?.subSubcategory)
            .filter(Boolean)
        )].sort();
    }, [products, filterSubcategory]);

    // Stats Logic
    const stats = useMemo(() => {
        const total = products.length;
        const activeOffers = products.filter(p => p.pricing?.discounts?.some(d => d.isActive && d.value > 0) || p.marketing?.promotionText).length;
        // Simple Average Discount of those who have it
        const discounts = products.map(p => p.pricing?.discounts?.find(d => d.isActive && d.value > 0)?.value || 0).filter(v => v > 0);
        const avgDiscount = discounts.length ? Math.round(discounts.reduce((a, b) => a + b, 0) / discounts.length) : 0;

        return { total, activeOffers, avgDiscount };
    }, [products]);


    // Selection Handlers
    const toggleSelectAll = () => {
        // Toggle only visible items
        const visibleIds = paginatedProducts.map(p => p._id);
        const allVisibleSelected = visibleIds.every(id => selectedProductIds.has(id));

        const newSet = new Set(selectedProductIds);
        if (allVisibleSelected) {
            // Deselect visible
            visibleIds.forEach(id => newSet.delete(id));
        } else {
            // Select visible
            visibleIds.forEach(id => newSet.add(id));
        }
        setSelectedProductIds(newSet);
    };

    const toggleSelect = (id) => {
        const newSet = new Set(selectedProductIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedProductIds(newSet);
    };

    // Discount Form Handlers
    const addTier = () => {
        const lastTier = discountTiers[discountTiers.length - 1];
        let nextMin = '1';
        if (lastTier && lastTier.max) {
            nextMin = String(Number(lastTier.max) + 1);
        }
        setDiscountTiers([...discountTiers, { min: nextMin, max: '', percentage: '' }]);
    };

    const removeTier = (index) => {
        setDiscountTiers(discountTiers.filter((_, i) => i !== index));
    };

    const updateTier = (index, field, value) => {
        const newTiers = [...discountTiers];
        newTiers[index][field] = value;
        // Auto-suggest next min if max changes
        if (field === 'max' && index < newTiers.length - 1) {
            newTiers[index + 1].min = String(Number(value) + 1);
        }
        setDiscountTiers(newTiers);
    };

    const handleApplyDiscount = async () => {
        if (selectedProductIds.size === 0) {
            error("Please select at least one product.");
            return;
        }

        let payload;

        if (activeTab === 'clear') {
            // Check if there are any discounts to clear on selected products
            const productsToClear = Array.from(selectedProductIds).map(id => products.find(prod => prod._id === id));
            const hasActiveDiscounts = productsToClear.some(p =>
                p.marketing?.promotionText ||
                p.pricing?.discounts?.some(d => d.isActive && d.value > 0) ||
                p.inventory?.bulkQuantityTiers?.length > 0
            );

            if (!hasActiveDiscounts) {
                error("None of the selected products have active discounts to clear.");
                return;
            }

            // Clear Discount Payload
            payload = {
                mode: 'remove',
                products: productsToClear.map(p => ({ id: p._id, collection: p.collection })),
                discount: {
                    label: '',
                    baseDiscount: 0,
                    tiers: []
                }
            };
        } else {
            // VALIDATE for Apply Mode
            const validTiers = discountTiers.filter(t => t.min && t.max && t.percentage);

            if (!baseDiscount) {
                error("A Base Discount is required to apply an offer.");
                return;
            }

            payload = {
                products: Array.from(selectedProductIds).map(id => {
                    const p = products.find(prod => prod._id === id);
                    return { id: p._id, collection: p.collection };
                }),
                discount: {
                    label: discountLabel,
                    baseDiscount: baseDiscount,
                    tiers: validTiers
                }
            };
        }

        try {
            await applyBulkDiscount(payload);
            const action = activeTab === 'clear' ? "Cleared discounts for" : "Applied discount to";
            success(`Successfully ${action} ${selectedProductIds.size} products!`);
            // Reload to show changes
            await loadProducts();
            setSelectedProductIds(new Set());
            // Reset form
            if (activeTab === 'clear') {
                setActiveTab('apply');
            } else {
                setDiscountLabel('');
                setBaseDiscount('');
                setDiscountTiers([{ min: '5', max: '', percentage: '' }]);
            }
        } catch (err) {
            error("Failed to update discount: " + err.message);
        }
    };

    const quickPercents = ['5', '10', '15', '20', '25', '50'];

    return (
        <div className="flex flex-col gap-4 sm:gap-6 pb-20 p-2 sm:p-0">
            {/* Modal */}
            {viewingProduct && (
                <ProductDiscountDetailsModal
                    product={viewingProduct}
                    onClose={() => setViewingProduct(null)}
                    onUpdate={loadProducts}
                />
            )}

            {/* Header & Stats */}
            <div className="flex flex-col gap-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Title Section with Mobile Refresh */}
                    <div className="flex items-center justify-between w-full md:w-auto">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
                                Discount Management
                            </h1>
                            <p className="text-slate-500 text-sm mt-1">
                                Manage promotional offers, bulk tiers, and pricing strategies.
                            </p>
                        </div>

                        {/* Mobile Refresh Button */}
                        <div className="md:hidden flex items-center gap-2">
                            <button
                                onClick={loadProducts}
                                className="flex items-center justify-center px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
                            >
                                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                            </button>
                        </div>
                    </div>

                    {/* Desktop Actions */}
                    <div className="flex items-center gap-3">
                        {/* Desktop Refresh Button */}
                        <button
                            onClick={loadProducts}
                            className="hidden md:flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-600 text-sm font-bold rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all active:scale-95 group"
                        >
                            <RefreshCw size={18} className={`group-hover:rotate-180 transition-transform duration-500 ${loading ? "animate-spin" : ""}`} />
                            <span className="hidden lg:inline">Refresh</span>
                        </button>

                        <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm text-sm flex items-center gap-2">
                            <CheckCircle size={16} className="text-primary-600" />
                            <span className="font-semibold text-slate-800">{selectedProductIds.size}</span>
                            <span className="text-slate-500">Selected</span>
                            {selectedProductIds.size > 0 && (
                                <button
                                    onClick={() => setSelectedProductIds(new Set())}
                                    className="ml-2 text-xs text-red-500 hover:text-red-700 font-medium"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <KPICard
                        title="Total Products"
                        value={stats.total}
                        icon={Layers}
                        color="primary"
                        subtitle="In your catalog"
                    />
                    <KPICard
                        title="Active Offers"
                        value={stats.activeOffers}
                        icon={Zap}
                        color="purple"
                        subtitle="Current promotions"
                    />
                    <KPICard
                        title="Avg. Discount"
                        value={`${stats.avgDiscount}%`}
                        icon={BarChart3}
                        color="emerald"
                        subtitle="Across all offers"
                    />
                </div>
            </div>

            {/* Filter Bar */}
            <div className={`bg-white p-3 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-4 ${selectedProductIds.size > 0 ? 'ring-2 ring-primary-100' : ''}`}>

                {/* Search Bar - Always Visible */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Search products by name or SKU..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm transition-all shadow-sm"
                    />
                </div>

                {/* Mobile Filter Toggle */}
                <button
                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                    className="md:hidden w-full flex items-center justify-between px-4 py-2.5 text-primary-600 rounded-lg text-sm font-bold bg-primary-50 border border-primary-100 mb-2 transition-colors"
                >
                    <span className="flex items-center gap-2">
                        <Filter size={16} />
                        Filters
                    </span>
                    {showMobileFilters ? <X size={16} /> : <Filter size={16} />}
                </button>

                {/* Filter Dropdowns - Collapsible on Mobile */}
                <div className={`${showMobileFilters ? 'grid' : 'hidden'} md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in`}>
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm bg-white font-medium text-slate-700 shadow-sm transition-all hover:border-primary-300 cursor-pointer"
                    >
                        <option value="all">All Status</option>
                        <option value="discounted">⚡ Discounted</option>
                        <option value="none">Empty / Regular</option>
                    </select>

                    <select
                        value={filterCategory}
                        onChange={(e) => { setFilterCategory(e.target.value); setFilterSubcategory(''); setFilterSubSubcategory(''); }}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm bg-white font-medium text-slate-700 shadow-sm transition-all hover:border-primary-300 cursor-pointer"
                    >
                        <option value="">All Categories</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    <select
                        value={filterSubcategory}
                        onChange={(e) => { setFilterSubcategory(e.target.value); setFilterSubSubcategory(''); }}
                        disabled={!filterCategory}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 font-medium text-slate-700 shadow-sm transition-all hover:border-primary-300 cursor-pointer"
                    >
                        <option value="">Subcategories</option>
                        {subcategories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    <select
                        value={filterSubSubcategory}
                        onChange={(e) => setFilterSubSubcategory(e.target.value)}
                        disabled={!filterSubcategory}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 font-medium text-slate-700 shadow-sm transition-all hover:border-primary-300 cursor-pointer"
                    >
                        <option value="">Sub-Subcategories</option>
                        {subSubcategories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            {/* Product Table */}
            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Product Table - Left Column */}
                <div className="flex-1 w-full min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-2">
                            <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                            <p className="text-sm">Loading products...</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto flex-1 hidden md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0 z-10">
                                        <tr>
                                            <th className="p-4 w-12 text-center">
                                                <button
                                                    onClick={toggleSelectAll}
                                                    className="text-slate-400 hover:text-primary-600 transition-colors"
                                                >
                                                    {paginatedProducts.length > 0 && paginatedProducts.every(p => selectedProductIds.has(p._id)) ? (
                                                        <CheckSquare size={18} className="text-primary-600" />
                                                    ) : (
                                                        <Square size={18} />
                                                    )}
                                                </button>
                                            </th>
                                            <th className="p-4">Product Details</th>
                                            <th className="p-4">Categorization</th>
                                            <th className="p-4">Current Offers</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {paginatedProducts.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="p-12 text-center">
                                                    <div className="flex flex-col items-center justify-center text-slate-400">
                                                        <Filter size={32} className="mb-3 opacity-50" />
                                                        <p className="text-base font-medium text-slate-500">No products found</p>
                                                        <p className="text-sm">Try adjusting your filters.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedProducts.map((p, idx) => {
                                                const isSelected = selectedProductIds.has(p._id);
                                                const hasActiveDiscount = p.pricing?.discounts?.[0]?.value > 0;
                                                return (
                                                    <tr
                                                        key={p._id || idx}
                                                        className={`group hover:bg-primary-50/50 cursor-pointer transition-colors border-l-4 ${isSelected ? 'bg-primary-50/30 border-l-primary-500' : 'border-l-transparent'}`}
                                                        onClick={() => toggleSelect(p._id)}
                                                    >
                                                        <td className="p-4 text-center">
                                                            <div className={`transition-colors ${isSelected ? 'text-primary-600' : 'text-slate-300 group-hover:text-slate-400'}`}>
                                                                {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex items-start gap-3">
                                                                <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex-shrink-0 overflow-hidden relative">
                                                                    {p.characteristics?.images?.primary?.[0] ?
                                                                        <img src={p.characteristics.images.primary[0]} alt="" className="w-full h-full object-cover" /> :
                                                                        <div className="w-full h-full flex items-center justify-center">
                                                                            <Tag className="w-5 h-5 text-slate-300" />
                                                                        </div>
                                                                    }
                                                                    {hasActiveDiscount && (
                                                                        <div className="absolute top-0 right-0 bg-red-500 w-3 h-3 rounded-bl-lg"></div>
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div
                                                                        className="font-medium text-slate-900 group-hover:text-primary-700 transition-colors line-clamp-2 hover:underline z-10 relative"
                                                                        onClick={(e) => { e.stopPropagation(); setViewingProduct(p); }}
                                                                    >
                                                                        {p.characteristics?.title}
                                                                    </div>
                                                                    <div className="text-xs text-slate-500 font-mono mt-0.5">{p.identifiers?.sku}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="text-slate-700 font-medium">{p.anchor?.category}</div>
                                                            <div className="text-xs text-slate-500">{p.anchor?.subcategory}</div>
                                                            {p.anchor?.subSubcategory && (
                                                                <div className="text-[10px] text-slate-400 mt-0.5">{p.anchor?.subSubcategory}</div>
                                                            )}
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="font-bold text-slate-900">₹{p.pricing?.basePrice}</div>
                                                            <div className="space-y-1 mt-1">
                                                                {p.pricing?.discounts?.[0]?.value > 0 && (
                                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                                                                        <Percent size={10} />
                                                                        {p.pricing.discounts[0].value}% Off
                                                                    </span>
                                                                )}
                                                                {p.marketing?.promotionText ? (
                                                                    <div className="text-[10px] text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100 truncate max-w-[120px]">
                                                                        {p.marketing.promotionText}
                                                                    </div>
                                                                ) : (
                                                                    !p.pricing?.discounts?.[0]?.value && (
                                                                        <span className="text-[10px] text-slate-400 italic">No offers</span>
                                                                    )
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            }))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile Card View (< md) */}
                            <div className="md:hidden flex-1 bg-gray-50 p-2 space-y-3 overflow-y-auto">
                                {/* Select All for Mobile */}
                                {paginatedProducts.length > 0 && (
                                    <div className="flex items-center justify-between px-2 pb-2">
                                        <button
                                            onClick={toggleSelectAll}
                                            className="text-xs font-bold text-slate-500 flex items-center gap-2"
                                        >
                                            {paginatedProducts.every(p => selectedProductIds.has(p._id)) ? (
                                                <CheckSquare size={16} className="text-primary-600" />
                                            ) : (
                                                <Square size={16} />
                                            )}
                                            Select All
                                        </button>
                                        <span className="text-xs text-slate-400">{paginatedProducts.length} items</span>
                                    </div>
                                )}

                                {paginatedProducts.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center text-slate-400 py-10">
                                        <Filter size={32} className="mb-3 opacity-50" />
                                        <p className="text-sm font-medium text-slate-500">No products found</p>
                                    </div>
                                ) : (
                                    paginatedProducts.map((p, idx) => {
                                        const isSelected = selectedProductIds.has(p._id);
                                        const hasActiveDiscount = p.pricing?.discounts?.[0]?.value > 0;
                                        return (
                                            <div
                                                key={p._id || idx}
                                                className={`bg-white rounded-xl border p-3 shadow-sm active:scale-[0.99] transition-all relative overflow-hidden ${isSelected ? 'border-primary-500 ring-1 ring-primary-500' : 'border-gray-200'}`}
                                                onClick={() => setViewingProduct(p)}
                                            >
                                                {/* Selection Checkbox (Mobile Tap Target) */}
                                                <div
                                                    className="absolute top-0 right-0 p-3 z-10"
                                                    onClick={(e) => { e.stopPropagation(); toggleSelect(p._id); }}
                                                >
                                                    {isSelected ? (
                                                        <CheckSquare size={22} className="text-primary-600 bg-white rounded-sm" />
                                                    ) : (
                                                        <Square size={22} className="text-slate-300 bg-white rounded-sm" />
                                                    )}
                                                </div>

                                                <div className="flex gap-3">
                                                    {/* Image */}
                                                    <div className="w-16 xs:w-20 h-16 xs:h-20 rounded-lg bg-gray-100 shrink-0 border border-gray-100 overflow-hidden relative">
                                                        {p.characteristics?.images?.primary?.[0] ?
                                                            <img src={p.characteristics.images.primary[0]} alt="" className="w-full h-full object-cover" /> :
                                                            <div className="w-full h-full flex items-center justify-center"><Tag className="w-5 xs:w-6 h-5 xs:h-6 text-gray-300" /></div>
                                                        }
                                                        {hasActiveDiscount && (
                                                            <div className="absolute top-0 left-0 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-br-lg shadow-sm">
                                                                -{p.pricing.discounts[0].value}%
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Info */}
                                                    <div className="flex-1 min-w-0 pr-8">
                                                        <h4 className="font-semibold text-slate-900 text-sm line-clamp-2 leading-tight mb-1.5">
                                                            {p.characteristics?.title}
                                                        </h4>

                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className="text-xs text-slate-500 font-mono tracking-tight bg-slate-50 px-1 rounded">{p.identifiers?.sku}</span>
                                                        </div>

                                                        <div className="flex items-center flex-wrap gap-2">
                                                            <span className="text-sm font-bold text-slate-900">₹{p.pricing?.basePrice?.toLocaleString()}</span>

                                                            {p.marketing?.promotionText && (
                                                                <div className="text-[10px] text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100 truncate max-w-[100px]">
                                                                    {p.marketing.promotionText}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </>
                    )}

                    {!loading && totalPages > 1 && (
                        <div className="p-2 xs:p-3 sm:p-4 bg-white border-t border-slate-200 sticky bottom-0 z-20">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    )}

                    <div className="p-3 xs:p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
                        <span>Showing {paginatedProducts.length} of {filteredProducts.length} items</span>
                    </div>
                </div>

                {/* Discount Form - Right Sticky Sidebar */}
                <div className="w-full lg:w-[350px] xl:w-[400px] flex-shrink-0 lg:sticky lg:top-4 h-fit bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden ring-1 ring-slate-100">
                    <div className="flex flex-col xs:flex-row border-b border-slate-100 bg-slate-50/50">
                        <button
                            onClick={() => setActiveTab('apply')}
                            className={`flex-1 py-3 text-sm font-semibold text-center transition-colors ${activeTab === 'apply' ? 'text-primary-600 bg-white border-b-2 border-primary-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <Tag className="w-4 h-4" /> Apply
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('clear')}
                            className={`flex-1 py-3 text-sm font-semibold text-center transition-colors ${activeTab === 'clear' ? 'text-red-600 bg-white border-b-2 border-red-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <RotateCcw className="w-4 h-4" /> Clear
                            </span>
                        </button>
                    </div>

                    <div className="p-4 xs:p-5">
                        {activeTab === 'apply' ? (
                            <div className="space-y-5 xs:space-y-6">
                                {/* 2. Base Discount Section (Moved Up, Required) */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 mb-2 xs:mb-3 flex items-center gap-2">
                                        <Percent size={16} className="text-emerald-500" />
                                        <span>Flat Discount <span className="text-red-500">*</span></span>
                                    </h3>
                                    <div className="flex flex-wrap gap-2 mb-3">
                                        {quickPercents.map(p => (
                                            <button
                                                key={p}
                                                onClick={() => setBaseDiscount(p)}
                                                className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${baseDiscount === p ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}
                                            >
                                                {p}%
                                            </button>
                                        ))}
                                    </div>
                                    <div className="relative max-w-[200px]">
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            value={baseDiscount}
                                            onChange={(e) => setBaseDiscount(e.target.value)}
                                            className="w-full pl-3 pr-8 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                                            placeholder="Custom %"
                                        />
                                        <span className="absolute right-3 top-2.5 text-slate-400 text-sm">%</span>
                                    </div>
                                </div>

                                {/* 1. Label Section (Optional) */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 mb-2 xs:mb-3 flex items-center gap-2">
                                        <Tag size={16} className="text-purple-500" />
                                        <span>Promotion Label <span className="text-slate-400 font-normal text-xs">(Optional)</span></span>
                                    </h3>
                                    <input
                                        type="text"
                                        value={discountLabel}
                                        onChange={(e) => setDiscountLabel(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                                        placeholder="e.g. Mega Sale 2024"
                                    />
                                    <p className="text-xs text-slate-400 mt-2">Appears on product cards.</p>
                                </div>

                                {/* 3. Bulk Tiers Section (Optional) */}
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                            <Layers size={16} className="text-blue-500" />
                                            <span>Bulk Tiers <span className="text-slate-400 font-normal text-xs">(Optional)</span></span>
                                        </h3>
                                        <button onClick={addTier} className="text-xs font-bold text-primary-600 hover:bg-primary-50 px-2 py-1 rounded flex items-center gap-1"><Plus size={14} /> Add</button>
                                    </div>
                                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                                        {discountTiers.map((tier, idx) => (
                                            <div key={idx} className="flex flex-wrap gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                <div className="flex items-center gap-1 flex-1 min-w-[100px]">
                                                    <input type="number" placeholder="Min" value={tier.min} onChange={(e) => updateTier(idx, 'min', e.target.value)} className="w-[45%] px-2 py-1.5 rounded border border-slate-200 text-sm focus:border-primary-400 outline-none" />
                                                    <span className="text-slate-300">-</span>
                                                    <input type="number" placeholder="Max" value={tier.max} onChange={(e) => updateTier(idx, 'max', e.target.value)} className="w-[45%] px-2 py-1.5 rounded border border-slate-200 text-sm focus:border-primary-400 outline-none" />
                                                </div>

                                                <div className="flex items-center gap-2 flex-shrink-0">
                                                    <span className="text-slate-400 font-bold">=</span>
                                                    <div className="relative w-14 sm:w-16">
                                                        <input type="number" value={tier.percentage} onChange={(e) => updateTier(idx, 'percentage', e.target.value)} className="w-full px-2 py-1.5 rounded border border-green-200 bg-green-50 text-green-700 text-sm font-medium focus:border-green-400 outline-none" />
                                                        <span className="absolute right-1 top-1.5 text-xs text-green-600">%</span>
                                                    </div>
                                                    <button onClick={() => removeTier(idx)} className="text-slate-400 hover:text-red-500 p-1 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                                                </div>
                                            </div>
                                        ))}
                                        {discountTiers.length === 0 && <p className="text-xs text-slate-400 italic">No bulk tiers defined.</p>}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Trash2 size={28} className="text-red-500" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-800">Confirm Removal</h3>
                                <p className="text-slate-500 mt-2 text-sm leading-relaxed">
                                    All active discounts (labels, base % off, and bulk tiers) will be removed from the <strong className="text-slate-900">{selectedProductIds.size} selected</strong> products.
                                </p>
                            </div>
                        )}

                        <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end sticky bottom-0 bg-white z-10">
                            <button
                                onClick={handleApplyDiscount}
                                disabled={selectedProductIds.size === 0}
                                className={`w-full px-6 py-3 rounded-xl font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 ${activeTab === 'clear'
                                    ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-900/20 disabled:bg-slate-200 disabled:text-slate-400'
                                    : 'bg-primary-900 hover:bg-primary-800 text-white shadow-primary-900/20 disabled:bg-slate-200 disabled:text-slate-400'
                                    }`}
                            >
                                {activeTab === 'clear' ? <Trash2 size={18} /> : <Save size={18} />}
                                {activeTab === 'clear' ? 'Remove Offers' : 'Apply Offer'}
                            </button>
                        </div>
                    </div>
                </div>
            </div >
        </div >
    );
};

export default AdminDiscount;