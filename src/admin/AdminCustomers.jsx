import React, { useEffect, useState } from "react";
import {
    User,
    Search,
    RefreshCw,
    Mail,
    ShoppingBag,
    Eye,
    Calendar,
    Package,
    MapPin,
    ChevronDown,
    ChevronUp,
    XCircle,
    Filter,
    X,
    ChevronRight,
    ChevronLeft,
    PackageSearch,
    Download
} from "lucide-react";

import {
    getAllUsers,
    getAllOrders
} from "../api/admin.js";
import { createLog } from "../api/logs.js";
import Pagination from "./Pagination.jsx";
import { useToast } from "../context/ToastContext";

// Navigation helper
const navigateToOrder = (orderId) => {
    window.location.hash = `#admin/orders?id=${orderId}`;
};

const AdminCustomers = () => {
    const { success, error: toastError } = useToast();
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [customerTypeFilter, setCustomerTypeFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerOrders, setCustomerOrders] = useState([]); // Changed directly to array
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCustomers();
        }, 500);
        return () => clearTimeout(timer);
    }, [search, customerTypeFilter]);

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            const params = {
                role: 'customer',
                search: search
            };

            // Fetch Users and All Orders
            const [usersRes, ordersRes] = await Promise.all([
                getAllUsers(params),
                getAllOrders()
            ]);

            let list = [];
            if (Array.isArray(usersRes)) list = usersRes;
            else if (Array.isArray(usersRes.users)) list = usersRes.users;
            else if (Array.isArray(usersRes.data)) list = usersRes.data;

            // Normalize Orders
            const allOrders = Array.isArray(ordersRes) ? ordersRes : (ordersRes.orders || []);

            // Helper to check if order is "successful" (not cancelled/returned)
            const isSuccessful = (status) => !['cancelled', 'returned', 'refunded', 'return_requested', 'return_rejected'].includes(status?.toLowerCase());

            // Process Customers with Order Stats
            let customerList = list
                .filter(u => u.role === 'customer')
                .map(customer => {
                    const userOrders = allOrders.filter(o => (o.userId === customer._id || o.user?._id === customer._id) && isSuccessful(o.status));

                    const totalOrders = userOrders.length;

                    // Get latest order date
                    const dates = userOrders.map(o => new Date(o.createdAt)).sort((a, b) => b - a);
                    const lastOrderDate = dates.length > 0 ? dates[0] : null;

                    return {
                        ...customer,
                        stats: {
                            totalOrders,
                            lastOrderDate
                        }
                    };
                });

            // Filter Logic
            if (customerTypeFilter !== 'all') {
                const now = new Date();
                const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

                customerList = customerList.filter(customer => {
                    const totalOrders = customer.stats?.totalOrders || 0;
                    const lastOrderDate = customer.stats?.lastOrderDate ? new Date(customer.stats.lastOrderDate) : null;
                    const daysSinceLastOrder = lastOrderDate ? (now - lastOrderDate) / (1000 * 60 * 60 * 24) : 999;

                    if (customerTypeFilter === 'new') {
                        // New: Joined < 30 days ago AND Not yet Regular (< 2 orders)
                        const joinDate = new Date(customer.createdAt);
                        const isNew = (now - joinDate) < THIRTY_DAYS_MS;
                        return isNew && totalOrders < 2;
                    } else if (customerTypeFilter === 'regular') {
                        // Regular (Active): >= 2 orders AND Last order <= 45 days ago
                        return totalOrders >= 2 && daysSinceLastOrder <= 45;
                    } else if (customerTypeFilter === 'dormant') {
                        // Dormant (Inactive Regular): >= 2 orders BUT Last order > 45 days ago
                        return totalOrders >= 2 && daysSinceLastOrder > 45;
                    }
                    return true;
                });
            }

            setCustomers(customerList);
            setCurrentPage(1);
        } catch (err) {
            console.error("Error fetching customers:", err);
            toastError("Failed to load customers");
        } finally {
            setLoading(false);
        }
    };

    const fetchCustomerOrders = async (userId) => {
        try {
            setOrdersLoading(true);
            const allOrders = await getAllOrders();
            const customerOrders = Array.isArray(allOrders) ? allOrders : (allOrders.orders || []);

            const userOrders = customerOrders.filter(o => o.userId === userId || o.user?._id === userId);

            // Sort by date desc
            userOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            setCustomerOrders(userOrders);
        } catch (err) {
            console.error("Error fetching customer orders:", err);
            toastError("Failed to load order history");
        } finally {
            setOrdersLoading(false);
        }
    };

    const handleViewCustomer = (customer) => {
        setSelectedCustomer(customer);
        fetchCustomerOrders(customer._id);
    };

    const closeDetailView = () => {
        setSelectedCustomer(null);
        setCustomerOrders([]);
    };

    // Pagination
    const totalPages = Math.ceil(customers.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedCustomers = customers.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    if (loading && !selectedCustomer) {
        return (
            <div className="flex justify-center items-center h-screen bg-gray-50">
                <div className="text-center">
                    <RefreshCw className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Loading customers...</p>
                </div>
            </div>
        );
    }

    // Helper for Order Status Badge
    const getStatusBadge = (status) => {
        const s = status?.toLowerCase() || "pending";
        const colors = {
            pending: "bg-yellow-100 text-yellow-700",
            confirmed: "bg-blue-100 text-blue-700",
            processing: "bg-purple-100 text-purple-700",
            shipped: "bg-primary-100 text-primary-700",
            delivered: "bg-green-100 text-green-700",
            cancelled: "bg-red-100 text-red-700",
            returned: "bg-gray-100 text-gray-700",
            refunded: "bg-teal-100 text-teal-700",
        };
        return (
            <span className={`px-2 py-0.5 text-xs rounded-full font-semibold uppercase ${colors[s] || "bg-gray-100 text-gray-700"}`}>
                {s.replace(/_/g, " ")}
            </span>
        );
    };

    const getCustomerType = (customer) => {
        const now = new Date();
        const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
        const FORTY_FIVE_DAYS_MS = 45 * 24 * 60 * 60 * 1000;

        const totalOrders = customer.stats?.totalOrders || 0;
        const lastOrderDate = customer.stats?.lastOrderDate ? new Date(customer.stats.lastOrderDate) : null;

        // Check High Value / Multiple Orders
        if (totalOrders >= 2) {
            // Check Recency
            if (lastOrderDate && (now - lastOrderDate) <= FORTY_FIVE_DAYS_MS) {
                return 'regular'; // Active Regular
            } else {
                return 'inactive'; // Dormant/Inactive Regular
            }
        }

        // Check New Status: Joined < 30 days
        const joinDate = new Date(customer.createdAt);
        if ((now - joinDate) < THIRTY_DAYS_MS) {
            return 'new';
        }

        return 'standard';
        return 'standard';
    };

    // Export to CSV
    const exportToCSV = async () => {
        try {
            setIsExporting(true);

            if (customers.length === 0) {
                toastError("No customers to export");
                setIsExporting(false);
                return;
            }

            const headers = [
                'Customer ID',
                'Full Name',
                'Email',
                'Joined Date',
                'Type',
                'Total Orders',
                'Last Order Date'
            ];

            const rows = customers.map(customer => {
                const type = getCustomerType(customer);
                return [
                    customer._id,
                    customer.fullName,
                    customer.email,
                    new Date(customer.createdAt).toLocaleDateString('en-IN'),
                    type.toUpperCase(),
                    customer.stats?.totalOrders || 0,
                    customer.stats?.lastOrderDate
                        ? new Date(customer.stats.lastOrderDate).toLocaleDateString('en-IN')
                        : 'N/A'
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
            a.download = `customers_export_${new Date().toISOString().split('T')[0]}.csv`;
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
                category: 'customers',
                targetType: 'export',
                targetName: 'Customers Export',
                ipAddress: ipAddress,
                details: {
                    file: a.download,
                    count: customers.length,
                    filters: {
                        type: customerTypeFilter,
                        search: search
                    }
                }
            });

            // Use success from generic toast hook if available, but here we only imported useToast which returns error
            // We can use toastError for now if success is not destructured. 
            // Wait, lines 35: const { error: toastError } = useToast();
            // I should check if success is available.
            // Line 27: import { useToast } from "../context/ToastContext";
            // Usually it exposes success too.
        } catch (err) {
            console.error('Export failed:', err);
            toastError(`Failed to export customers: ${err.message}`);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="p-3 xs:p-4 lg:p-6 bg-gray-50 min-h-screen font-sans text-slate-900 overflow-x-hidden [&::-webkit-scrollbar]:hidden">

            {selectedCustomer && (
                <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm z-50 flex justify-center items-center p-4 transition-opacity duration-300" onClick={closeDetailView}>
                    <div
                        className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-fade-in-up border border-white/20"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="bg-primary-900 p-4 xs:p-5 text-white flex justify-between items-center shrink-0 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                            <div className="relative z-10 flex-1 min-w-0 pr-4">
                                <h2 className="text-lg xs:text-xl sm:text-2xl font-bold flex items-center gap-3">
                                    <div className="p-2 bg-white/10 rounded-xl shrink-0">
                                        <User className="text-primary-400 w-5 h-5 xs:w-6 xs:h-6" />
                                    </div>
                                    <span className="truncate">Customer Details</span>
                                </h2>
                                <p className="text-slate-400 text-xs font-mono mt-1 ml-1 opacity-80 truncate">ID: {selectedCustomer._id}</p>
                            </div>
                            <button onClick={closeDetailView} className="text-slate-400 hover:text-white hover:bg-white/10 rounded-xl p-2 transition-all relative z-10 shrink-0">
                                <XCircle size={24} />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-3 xs:p-4 sm:p-6 overflow-y-auto text-primary-600 flex-1 space-y-4 xs:space-y-6">
                            {/* Customer Profile Card */}
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 text-primary-600 rounded-bl-full -mr-4 -mt-4 z-0 pointer-events-none"></div>
                                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3 relative z-10">
                                    <User className="text-primary-600" size={20} />
                                    Profile Information
                                </h3>
                                <div className="flex flex-col md:flex-row gap-8 relative z-10">
                                    {/* Avatar & Basic Info */}
                                    <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-[200px]">
                                        <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-4xl mb-4 border-4 border-white shadow-lg ring-1 ring-slate-200">
                                            {selectedCustomer.fullName?.charAt(0).toUpperCase()}
                                        </div>
                                        <h4 className="text-2xl font-bold text-slate-900">{selectedCustomer.fullName}</h4>
                                        <div className="flex items-center gap-2 text-slate-500 mt-2 text-sm font-medium">
                                            <Calendar size={14} />
                                            <span>Joined {new Date(selectedCustomer.createdAt).toLocaleDateString()}</span>
                                        </div>

                                        {/* Status Tags */}
                                        <div className="mt-4">
                                            {(() => {
                                                const type = getCustomerType(selectedCustomer);
                                                if (type === 'regular') return <span className="bg-primary-100 text-primary-700 px-4 py-1.5 rounded-full text-xs font-bold ring-1 ring-primary-200 shadow-sm">REGULAR CUSTOMER</span>;
                                                if (type === 'dormant') return <span className="bg-orange-100 text-orange-700 px-4 py-1.5 rounded-full text-xs font-bold ring-1 ring-orange-200 shadow-sm">DORMANT CUSTOMER</span>;
                                                if (type === 'new') return <span className="bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-full text-xs font-bold ring-1 ring-emerald-200 shadow-sm">NEW CUSTOMER</span>;
                                                return <span className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-full text-xs font-bold ring-1 ring-slate-200 shadow-sm">STANDARD CUSTOMER</span>;
                                            })()}
                                        </div>
                                    </div>

                                    {/* Detailed Stats & Contact */}
                                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm text-primary-600/50 rounded-2xl p-6 border border-slate-100">
                                        <div>
                                            <span className="text-slate-400 block text-xs uppercase font-bold tracking-wider mb-1.5">Email Address</span>
                                            <span className="font-semibold text-slate-900 flex items-center gap-2 text-base">
                                                <Mail size={16} className="text-slate-400" /> {selectedCustomer.email}
                                            </span>
                                        </div>

                                        {/* Dynamically derived Phone */}
                                        {(() => {
                                            const derivedPhone = selectedCustomer.phone ||
                                                (customerOrders.length > 0 && (customerOrders[0].billingAddress?.phone || customerOrders[0].shippingAddress?.phone)) || "N/A";
                                            return (
                                                <div>
                                                    <span className="text-slate-400 block text-xs uppercase font-bold tracking-wider mb-1.5">Phone Number</span>
                                                    <span className="font-semibold text-slate-900 flex items-center gap-2 text-base">
                                                        <span className="text-slate-400">📞</span> {derivedPhone}
                                                    </span>
                                                </div>
                                            );
                                        })()}

                                        <div>
                                            <span className="text-slate-400 block text-xs uppercase font-bold tracking-wider mb-1.5">Total Orders</span>
                                            <span className="font-bold text-slate-900 text-xl flex items-center gap-2">
                                                <ShoppingBag size={18} className="text-primary-600" />
                                                {selectedCustomer.stats?.totalOrders || 0}
                                            </span>
                                        </div>

                                        <div>
                                            <span className="text-slate-400 block text-xs uppercase font-bold tracking-wider mb-1.5">Last Activity</span>
                                            <span className="font-semibold text-slate-900 flex items-center gap-2 text-base">
                                                <Calendar size={16} className="text-slate-400" />
                                                {selectedCustomer.stats?.lastOrderDate
                                                    ? new Date(selectedCustomer.stats.lastOrderDate).toLocaleDateString()
                                                    : "No orders yet"}
                                            </span>
                                        </div>

                                        {/* Dynamically derived Address */}
                                        {(() => {
                                            const derivedAddress = selectedCustomer.billingAddress ||
                                                (customerOrders.length > 0 && (customerOrders[0].billingAddress || customerOrders[0].shippingAddress)) ||
                                                null;

                                            if (derivedAddress) {
                                                return (
                                                    <div className="sm:col-span-2 pt-4 mt-2 border-t border-slate-200">
                                                        <span className="text-slate-400 block text-xs uppercase font-bold tracking-wider mb-2">Primary Address</span>
                                                        <div className="flex gap-3 items-start">
                                                            <MapPin size={18} className="text-slate-400 mt-0.5 shrink-0" />
                                                            <p className="text-slate-800 leading-relaxed font-medium">
                                                                {derivedAddress.address}, {derivedAddress.city}, <br />
                                                                {derivedAddress.state} - {derivedAddress.pincode}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                </div>
                            </div>

                            {/* Order History Section */}
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                                <div className="p-5 border-b border-slate-100 flex justify-between items-center text-primary-600/80 backdrop-blur-sm">
                                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                        <ShoppingBag className="text-primary-600" size={20} />
                                        Order History
                                    </h3>
                                    <span className="text-xs font-bold px-3 py-1 bg-white border border-slate-200 rounded-full text-slate-600 shadow-sm">
                                        {customerOrders.length} Total
                                    </span>
                                </div>

                                <div className="p-4 sm:p-6 text-primary-600/30">
                                    {ordersLoading ? (
                                        <div className="flex justify-center py-12">
                                            <RefreshCw className="animate-spin text-primary-600 w-8 h-8" />
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {/* Unified Orders */}
                                            {customerOrders.length > 0 ? (
                                                <div className="grid grid-cols-1 gap-4">
                                                    {customerOrders.map(order => (
                                                        <div
                                                            key={order._id}
                                                            className="bg-white border boundary-gray-200 rounded-xl p-4 hover:shadow-md transition-all group relative overflow-hidden cursor-pointer flex flex-col sm:flex-row gap-4 items-center justify-between"
                                                            onClick={() => navigateToOrder(order.orderId)}
                                                            title="Click to view order details"
                                                        >
                                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                                                            <div className="flex flex-col gap-1.5 w-full sm:w-auto">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                                                        #{order.orderId}
                                                                    </span>
                                                                    {(order.orderType === 'bulk' || order.orderType === 'business_bulk') && (
                                                                        <span className="px-1.5 py-0.5 text-[10px] bg-purple-100 text-purple-700 rounded border border-purple-200 font-bold uppercase">
                                                                            BULK
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-slate-500 flex items-center gap-2">
                                                                    <Calendar size={12} />
                                                                    {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </p>
                                                            </div>

                                                            <div className="flex items-center justify-between w-full sm:w-auto gap-8">
                                                                <div className="text-left sm:text-right">
                                                                    <span className="block text-xs text-slate-400 uppercase font-bold">Total</span>
                                                                    <span className="font-bold text-slate-900 text-base">₹{order.orderSummary?.total?.toLocaleString()}</span>
                                                                </div>

                                                                <div className="text-left sm:text-right">
                                                                    <span className="block text-xs text-slate-400 uppercase font-bold mb-1">Status</span>
                                                                    {getStatusBadge(order.status)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
                                                    <PackageSearch className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                                                    <p className="text-slate-500 font-medium">No order history found.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Header - Responsive */}
            <div className="mb-6 sm:mb-8 animate-fade-in-down">
                {/* Wrapper */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">

                    {/* LEFT SIDE — Title + Mobile Refresh */}
                    <div className="flex flex-wrap items-center justify-between w-full sm:w-auto gap-2">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2 tracking-tight">
                            <div className="p-2 bg-white rounded-2xl shadow-sm border border-slate-100">
                                <User className="text-primary-600 w-6 h-6" />
                            </div>
                            <span className="hidden sm:inline">Customer Management</span>
                            <span className="sm:hidden text-xl">Customers</span>
                        </h1>

                        <div className="flex items-center gap-2 sm:hidden shrink-0">
                            <span className="bg-white text-slate-600 px-2 py-1.5 rounded-lg text-xs font-bold border border-slate-200 shadow-sm">
                                {customers.length}
                            </span>
                            {/* MOBILE Refresh only */}
                            <button
                                onClick={fetchCustomers}
                                className="flex items-center justify-center px-2 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
                            >
                                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                            </button>

                            {/* MOBILE Export */}
                            <button
                                onClick={exportToCSV}
                                disabled={isExporting || customers.length === 0}
                                className="flex items-center justify-center px-2 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all disabled:opacity-50"
                            >
                                <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                            </button>
                        </div>
                    </div>

                    {/* RIGHT SIDE — Desktop Buttons */}
                    <div className="hidden sm:flex gap-3">
                        <button
                            onClick={fetchCustomers}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 group"
                        >
                            <RefreshCw size={16} className={loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"} />
                            <span className="hidden sm:inline">Refresh</span>
                        </button>

                        <button
                            onClick={exportToCSV}
                            disabled={isExporting || customers.length === 0}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-900 text-white hover:bg-primary-800 text-sm font-bold rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Download size={16} className={isExporting ? "animate-bounce" : ""} />
                            <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export CSV'}</span>
                        </button>
                    </div>

                </div>

                <div className="flex items-center justify-between">
                    <p className="text-slate-500 text-base max-w-2xl ml-1 hidden sm:block">
                        View and manage your customer base, order history, and account status.
                    </p>
                    <p className="hidden sm:block text-sm font-medium text-slate-500 bg-white px-3 py-1 rounded-full shadow-sm border border-slate-100 ml-auto sm:ml-0">
                        Total: <span className="font-bold text-slate-900">{customers.length}</span>
                    </p>
                </div>
            </div>

            {/* Filters Section - Responsive */}
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/40 p-5 mb-8 border border-slate-100 animate-fade-in-up delay-75">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Search Bar */}
                    <div className="relative flex-1 group">
                        <Search
                            size={20}
                            className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors"
                        />
                        <input
                            type="text"
                            placeholder="Search customers by Name, Email, Phone..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-12 pr-4 py-3.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-slate-600 placeholder:text-slate-400 text-primary-600 focus:bg-white"
                        />
                    </div>

                    {/* Mobile Filter Toggle */}
                    <button
                        onClick={() => setShowMobileFilters(!showMobileFilters)}
                        className="lg:hidden w-full flex items-center justify-between px-4 py-3 text-primary-600 rounded-xl text-sm font-bold text-slate-700 border border-slate-200"
                    >
                        <span className="flex items-center gap-2">
                            <Filter size={16} />
                            Filters
                        </span>
                        {showMobileFilters ? <X size={16} /> : <ChevronRight size={16} />}
                    </button>

                    {/* Filters - Inline on Desktop, Collapsible on Mobile */}
                    <div className={`${showMobileFilters ? 'block' : 'hidden'} lg:block lg:w-64 relative`}>
                        <label className="lg:hidden text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide block ml-1">
                            Customer Type
                        </label>
                        <div className="relative">
                            <select
                                className="w-full pl-4 pr-10 py-3.5 text-primary-600 focus:bg-white border border-slate-200 rounded-xl text-sm shadow-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none appearance-none cursor-pointer font-bold text-slate-600 transition-all hover:border-slate-300"
                                value={customerTypeFilter}
                                onChange={(e) => setCustomerTypeFilter(e.target.value)}
                            >
                                <option value="all">All Customers</option>
                                <option value="new">New Customers</option>
                                <option value="regular">Regular Customers</option>
                                <option value="dormant">Dormant Customers</option>
                            </select>
                            <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Pagination */}
            <div className="mb-6 flex justify-center">
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    className="bg-white/50 backdrop-blur-sm rounded-xl shadow-sm p-2 border border-slate-100"
                />
            </div>

            {/* Customer Table/Cards - Responsive */}
            <div className="lg:bg-white lg:shadow-xl lg:shadow-slate-200/50 lg:rounded-2xl lg:overflow-hidden lg:border lg:border-slate-100 animate-fade-in-up delay-100">
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100">
                        <thead className="bg-primary-900 text-white text-xs uppercase font-bold tracking-wider">
                            <tr>
                                <th className="px-6 py-4 text-left rounded-tl-2xl">Customer</th>
                                <th className="px-6 py-4 text-left">Email</th>
                                <th className="px-6 py-4 text-left">Joined Date</th>
                                <th className="px-6 py-4 text-left rounded-tr-2xl">Total Orders</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedCustomers.length > 0 ? (
                                paginatedCustomers.map((customer) => (
                                    <tr key={customer._id} className="hover:text-primary-600 transition-colors cursor-pointer group" onClick={() => handleViewCustomer(customer)}>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-sm border border-slate-200">
                                                    {customer.fullName?.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-slate-900 group-hover:text-primary-600 transition-colors">
                                                        {customer.fullName}
                                                    </span>
                                                    {/* Status Badge */}
                                                    {(() => {
                                                        const type = getCustomerType(customer);
                                                        if (type === 'regular') {
                                                            return <span className="text-[10px] bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full w-fit font-bold mt-1 border border-primary-100 flex items-center gap-1">✨ REGULAR</span>;
                                                        } else if (type === 'dormant') {
                                                            return <span className="text-[10px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full w-fit font-bold mt-1 border border-orange-100 flex items-center gap-1">💤 DORMANT</span>;
                                                        } else if (type === 'new') {
                                                            return <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full w-fit font-bold mt-1 border border-emerald-100 flex items-center gap-1">🌱 NEW</span>;
                                                        } else {
                                                            return <span className="text-[10px] text-primary-600 text-slate-500 px-2 py-0.5 rounded-full w-fit mt-1 border border-slate-100">STANDARD</span>;
                                                        }
                                                    })()}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-slate-600">{customer.email}</td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {new Date(customer.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            {customer.stats && (
                                                <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-bold border border-slate-200">
                                                    {customer.stats.totalOrders} Orders
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="text-center py-16 text-slate-400">
                                        <div className="text-primary-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                            <User size={30} className="text-slate-300" />
                                        </div>
                                        <p className="text-lg font-bold text-slate-500">No customers found.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile/Tablet Card View */}
                <div className="lg:hidden space-y-4 p-3 sm:p-0 select-none">
                    {paginatedCustomers.length > 0 ? (
                        paginatedCustomers.map((customer) => (
                            <div
                                key={customer._id}
                                className="bg-white rounded-xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden active:scale-[0.99] transition-transform duration-200 animate-fade-in-up"
                                onClick={() => handleViewCustomer(customer)}
                            >
                                {/* Card Header - Premium Dark */}
                                <div className="bg-primary-900 p-3 sm:p-4 text-white relative overflow-hidden group-active:bg-primary-800 transition-colors">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                                    <div className="flex flex-col xs:flex-row justify-between items-start relative z-10 gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="text-[10px] font-bold uppercase tracking-wide opacity-70 border border-white/20 px-1.5 py-0.5 rounded">
                                                    Joined {new Date(customer.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <h3 className="font-bold text-base sm:text-lg text-white leading-tight break-words">
                                                {customer.fullName}
                                            </h3>
                                        </div>

                                        <div className="flex-shrink-0 self-start xs:self-auto">
                                            {(() => {
                                                const type = getCustomerType(customer);
                                                if (type === 'regular') {
                                                    return <span className="bg-white/10 text-white backdrop-blur-md border border-white/10 px-2 py-1 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1">✨ Regular</span>;
                                                } else if (type === 'dormant') {
                                                    return <span className="bg-orange-500/20 text-orange-100 border border-orange-500/30 px-2 py-1 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1">💤 Dormant</span>;
                                                } else if (type === 'new') {
                                                    return <span className="bg-emerald-500/20 text-emerald-100 border border-emerald-500/30 px-2 py-1 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1">🌱 New</span>;
                                                }
                                                return <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2 py-1 rounded-lg text-xs font-bold">Standard</span>;
                                            })()}
                                        </div>
                                    </div>
                                </div>

                                {/* Card Body */}
                                <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                                    {/* Email Info */}
                                    <div className="flex items-start gap-3 xs:gap-4">
                                        <div className="w-8 h-8 xs:w-10 xs:h-10 rounded-full bg-slate-50 text-slate-500 flex items-center justify-center border border-slate-100 shrink-0">
                                            <Mail size={16} className="xs:w-[18px] xs:h-[18px]" />
                                        </div>
                                        <div className="flex-1 min-w-0 pt-0.5">
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Email Address</p>
                                            <p className="font-bold text-slate-700 text-sm break-all">{customer.email}</p>
                                        </div>
                                    </div>

                                    {/* Stats Grid */}
                                    <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 xs:gap-4 pt-1">
                                        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-white text-primary-600 shadow-sm flex items-center justify-center shrink-0">
                                                <ShoppingBag size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Orders</p>
                                                <p className="font-bold text-slate-800">{customer.stats?.totalOrders || 0}</p>
                                            </div>
                                        </div>

                                        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-white text-emerald-600 shadow-sm flex items-center justify-center shrink-0">
                                                <Calendar size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Last Active</p>
                                                <p className="font-bold text-slate-800 text-xs truncate">
                                                    {customer.stats?.lastOrderDate
                                                        ? new Date(customer.stats.lastOrderDate).toLocaleDateString()
                                                        : 'Never'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Button */}


                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center animate-fade-in-up">
                            <div className="text-primary-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-primary-50">
                                <User size={30} className="text-primary-400" />
                            </div>
                            <p className="text-slate-500 font-bold">No customers found</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Pagination */}
            <div className="my-8 flex justify-center">
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    className="bg-white rounded-xl shadow-sm p-3 border border-slate-100"
                />
            </div>

            {/* Footer Stats - Matches AdminProducts */}
            <div className="bg-primary-900 rounded-2xl shadow-xl shadow-slate-900/20 p-5 border border-slate-800 text-slate-400 text-sm hidden sm:block">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        <span className="text-sm">
                            Showing <span className="font-bold text-white">{paginatedCustomers.length}</span> of{" "}
                            <span className="font-bold text-white">{customers.length}</span> customers
                        </span>
                        {customerTypeFilter !== "all" && (
                            <span className="text-xs opacity-75">
                                Filtered by type: <span className="font-bold text-white uppercase">{customerTypeFilter}</span>
                            </span>
                        )}
                    </div>
                    <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-slate-300">
                        Page {currentPage} of {totalPages}
                    </span>
                </div>
            </div>

        </div >
    );
};

export default AdminCustomers;
