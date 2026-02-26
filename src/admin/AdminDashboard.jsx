import React, { useState, useEffect } from 'react';
import {
  Users, Package, ShoppingBag, IndianRupee, TrendingUp, PlusCircle,
  BarChart3, List, AlertTriangle, ArrowRight, RefreshCw, X,
  MapPin, Mail, Phone, Calendar, Truck, CreditCard, CheckCircle,
  Clock, ShoppingCart, Search, XCircle
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line
} from 'recharts';

import { API_BASE_URL } from '../api/product.js';

const getAdminToken = () => {
  const admin = localStorage.getItem("currentAdmin");
  if (admin) {
    try {
      return JSON.parse(admin).token;
    } catch {
      localStorage.removeItem("currentAdmin");
    }
  }
  return null;
};

const adminApiCall = async (url, options = {}) => {
  const token = getAdminToken();
  if (!token) throw new Error("No authentication token found. Please log in again.");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem("currentAdmin");
      throw new Error("Session expired. Please log in again.");
    }
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Error ${res.status}: ${res.statusText}`);
  }

  return res.json();
};

// API Functions
const getAllUsers = () => adminApiCall(`${API_BASE_URL}/api/admin/users`);
const getAllOrders = () => adminApiCall(`${API_BASE_URL}/api/admin/orders`);
const getAllProducts = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/product?all=true`);
};


// KPI Card Component - Premium Report Style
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
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/40 border border-slate-100 p-4 sm:p-6 relative overflow-hidden group hover:scale-[1.02] transition-transform">
      <div className={`absolute top-0 right-0 w-24 h-24 ${styles.bg} rounded-full -mr-6 -mt-6 transition-transform group-hover:scale-110`}></div>
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div className={`p-3 ${styles.iconBg} ${styles.text} rounded-xl`}>
            <Icon size={24} />
          </div>
          {trend && (
            <span className={`flex items-center gap-1 text-xs font-bold ${styles.trendText} ${styles.trendBg} px-2 py-1 rounded-lg`}>
              {trendValue} {trend}
            </span>
          )}
        </div>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</p>
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
          {value}
        </h3>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-2 font-medium flex items-center gap-1">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

// Quick Action Button - Premium Design
const QuickActionButton = ({ label, icon: Icon, onClick, color = 'bg-primary-600' }) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-center gap-2 px-4 lg:px-6 py-2.5 lg:py-3.5 ${color} text-white text-sm lg:text-base font-semibold rounded-xl shadow-md shadow-primary-500/20 transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/40 hover:-translate-y-0.5 active:scale-95 active:shadow-sm whitespace-nowrap overflow-hidden relative group`}
  >
    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
    <Icon size={18} className="sm:w-5 sm:h-5 relative z-10" />
    <span className="relative z-10">{label}</span>
  </button>
);

const AllOrdersModal = ({ orders, onClose, onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const getStatusStyle = (status) => {
    const normalized = status?.toLowerCase() || "pending";
    const styles = {
      pending: "text-amber-700 bg-amber-50 ring-1 ring-inset ring-amber-600/20",
      confirmed: "text-blue-700 bg-blue-50 ring-1 ring-inset ring-blue-700/10",
      processing: "text-purple-700 bg-purple-50 ring-1 ring-inset ring-purple-700/10",
      shipped: "text-indigo-700 bg-indigo-50 ring-1 ring-inset ring-indigo-700/10",
      out_for_delivery: "text-sky-700 bg-sky-50 ring-1 ring-inset ring-sky-700/10 font-bold",
      delivered: "text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-600/20",
      cancelled: "text-red-700 bg-red-50 ring-1 ring-inset ring-red-600/10",
      returned: "text-slate-600 text-primary-600 ring-1 ring-inset ring-slate-500/10",
      return_requested: "text-orange-700 bg-orange-50 ring-1 ring-inset ring-orange-600/10",
      return_approved: "text-cyan-700 bg-cyan-50 ring-1 ring-inset ring-cyan-700/10",
      return_rejected: "text-rose-700 bg-rose-50 ring-1 ring-inset ring-rose-700/10",
    };
    return styles[normalized] || "text-slate-600 text-primary-600 ring-1 ring-inset ring-slate-500/10";
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredOrders = orders
    .filter((order) => {
      const matchesSearch =
        order.orderId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        order.status?.toLowerCase() === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-primary-900 p-6 flex justify-between items-center rounded-t-2xl relative overflow-hidden shrink-0">
          {/* Abstract background shape */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>

          <div className="flex justify-between items-start gap-3 relative z-10 w-full">
            <div className="flex-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-bold flex items-center gap-2 text-white">
                <List className="w-6 h-6 text-primary-400" />
                All Recent Orders
              </h3>
              <p className="text-slate-300 text-sm mt-1 ml-8 truncate">
                {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors -mr-2"
            >
              <XCircle size={26} />
            </button>
          </div>
        </div>

        {/* SEARCH + FILTER */}
        <div className="p-4 text-primary-600 border-b border-gray-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 bg-white transition-all shadow-sm"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2.5 px-4 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 shadow-sm cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="returned">Returned</option>
              <option value="return_requested">Return Requested</option>
              <option value="return_approved">Return Approved</option>
              <option value="return_rejected">Return Rejected</option>
            </select>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-0 text-primary-600">

          {/* MOBILE CARD VIEW (≤640px) */}
          <div className="sm:hidden space-y-3 p-2">
            {filteredOrders.length === 0 ? (
              <div className="flex flex-col items-center py-10">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8 text-slate-300" />
                </div>
                <p className="text-slate-500 text-sm font-medium">No orders found</p>
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order.orderId}
                  onClick={() => {
                    if (onNavigate) {
                      onNavigate("orders");
                      window.location.hash = `#admin/orders?id=${order.orderId}`;
                    }
                  }}
                  className="border border-slate-100 rounded-xl p-4 shadow-sm bg-white cursor-pointer hover:border-primary-300 transition-all active:scale-[0.98]"
                >
                  <p className="text-sm font-bold text-primary-600 mb-2 flex items-center gap-2">
                    <span className="bg-primary-50 px-2 py-0.5 rounded text-xs">#{order.orderId}</span>
                  </p>

                  <p className="text-sm font-semibold text-slate-900">
                    {order.userName || "Unknown"}
                  </p>
                  <p className="text-xs text-slate-500 mb-3">{order.email}</p>

                  <div className="flex justify-between items-center text-sm border-t border-dashed pt-3 mt-1">
                    <span className="text-slate-500">{formatDate(order.createdAt)}</span>
                    <span className="font-bold text-slate-900">₹{(order.orderSummary?.total || 0).toLocaleString("en-IN")}</span>
                  </div>

                  <div className="mt-3">
                    <span
                      className={`inline-block px-3 py-1 text-[10px] font-semibold rounded-full ${getStatusStyle(
                        order.status
                      )}`}
                    >
                      {order.status?.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* DESKTOP TABLE VIEW (≥640px) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="min-w-full text-sm divide-y divide-gray-100">
              <thead className="text-primary-600 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-slate-600 uppercase tracking-wider text-xs">Order ID</th>
                  <th className="px-6 py-4 text-left font-semibold text-slate-600 uppercase tracking-wider text-xs">Customer</th>
                  <th className="px-6 py-4 text-center font-semibold text-slate-600 uppercase tracking-wider text-xs">Date</th>
                  <th className="px-6 py-4 text-right font-semibold text-slate-600 uppercase tracking-wider text-xs">Total</th>
                  <th className="px-6 py-4 text-center font-semibold text-slate-600 uppercase tracking-wider text-xs">Status</th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-50">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="hover:bg-slate-50 transition-colors cursor-pointer group"
                    onClick={() => {
                      if (onNavigate) {
                        onNavigate("orders");
                        window.location.hash = `#admin/orders?id=${order.orderId}`;
                      }
                    }}
                  >
                    <td className="px-6 py-4">
                      <span className="font-mono font-medium text-primary-600 bg-primary-50/50 px-2 py-1 rounded">#{order.orderId}</span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{order.userName}</p>
                      <p className="text-xs text-slate-500">{order.email}</p>
                    </td>
                    <td className="px-6 py-4 text-center text-slate-600 font-medium">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-900">
                      ₹{(order.orderSummary?.total || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full inline-flex items-center gap-1.5 ${getStatusStyle(
                          order.status
                        )}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60"></span>
                        {order.status?.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>

        {/* FOOTER */}
        <div className="border-t border-gray-100 bg-white p-4">
          <button
            onClick={onClose}
            className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-semibold text-sm transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};




const LowStockProductsModal = ({ products, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");

  const LOW_STOCK_THRESHOLD = 20;

  const lowStockProducts = products
    .filter((p) => (p.inventory?.availableQuantity || 0) < LOW_STOCK_THRESHOLD)
    .sort((a, b) => (a.inventory?.availableQuantity || 0) - (b.inventory?.availableQuantity || 0));

  const filtered = lowStockProducts.filter((p) => {
    const name = p.identifiers?.name || p.characteristics?.title || "";
    const category = p.anchor?.category || "";
    return (
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-primary-900 p-6 flex justify-between items-center rounded-t-2xl relative overflow-hidden shrink-0">
          {/* Background effect */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>

          <div className="flex justify-between items-start gap-3 relative z-10 w-full">
            <div className="flex-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-bold flex items-center gap-2 text-white">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                Low Stock Products
              </h3>
              <p className="text-slate-300 text-sm mt-1 ml-8 truncate">
                {filtered.length} product{filtered.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors -mr-2"
            >
              <XCircle size={26} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="text-primary-600 p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto">

          {/* SEARCH BAR */}
          <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-slate-100">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-slate-200 rounded-xl pl-10 py-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-none"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            </div>
          </div>

          {/* TABLE FOR DESKTOP / CARDS FOR MOBILE */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">

            {/* RESPONSIVE GRID VIEW (All Screens) */}
            <div className="grid grid-cols-1 gap-3 p-3">
              {filtered.length === 0 ? (
                <div className="col-span-full flex flex-col items-center py-10">
                  <Package className="w-16 h-16 text-slate-300 mb-4" />
                  <p className="text-slate-600 text-lg font-medium">No low stock products found</p>
                </div>
              ) : (
                filtered.map((p, index) => {
                  const name = p.identifiers?.name || p.characteristics?.title || "";
                  const category = p.anchor?.category || "";
                  const price = p.pricing?.basePrice || 0;
                  const stock = p.inventory?.availableQuantity || 0;
                  const img =
                    p.media?.images?.[0] ||
                    p.characteristics?.images?.primary?.[0] ||
                    "/placeholder-product.png";

                  return (
                    <div
                      key={p._id || `low-stock-${index}`}
                      className="border border-slate-100 rounded-xl p-3 flex gap-3 items-start shadow-sm bg-white transition-all hover:shadow-md hover:border-primary-200 active:scale-[0.98] group"
                    >
                      <div className="w-16 h-16 rounded-lg border border-slate-100 overflow-hidden shrink-0 bg-gray-50">
                        <img
                          src={img}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          alt=""
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900 line-clamp-1">{name}</p>
                            <p className="text-xs text-slate-500 mb-1">{category}</p>
                          </div>
                          <p className="text-sm font-bold text-slate-800 shrink-0">
                            ₹{price.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold rounded-full border 
                          ${stock < 5
                                ? "bg-red-50 text-red-700 border-red-200"
                                : stock < 10
                                  ? "bg-orange-50 text-orange-700 border-orange-200"
                                  : "bg-yellow-50 text-yellow-700 border-yellow-200"
                              }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${stock < 5 ? 'bg-red-500' : stock < 10 ? 'bg-orange-500' : 'bg-yellow-500'}`}></span>
                            {stock} units left
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="border-t border-gray-100 bg-white p-4">
          <button
            onClick={onClose}
            className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-semibold text-sm transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};


const OrderDetailsModal = ({ order, onClose, onNavigate }) => {
  if (!order) return null;

  const getStatusStyle = (status) => {
    const normalized = status?.toLowerCase() || "pending";
    const styles = {
      pending: "text-amber-700 bg-amber-50 ring-1 ring-amber-500/20",
      confirmed: "text-blue-700 bg-blue-50 ring-1 ring-blue-500/20",
      processing: "text-purple-700 bg-purple-50 ring-1 ring-purple-500/20",
      shipped: "text-indigo-700 bg-indigo-50 ring-1 ring-indigo-500/20",
      delivered: "text-emerald-700 bg-emerald-50 ring-1 ring-emerald-500/20",
      cancelled: "text-red-700 bg-red-50 ring-1 ring-red-500/20",
      returned: "text-slate-600 text-primary-600 ring-1 ring-slate-500/20",
      return_requested: "text-orange-700 bg-orange-50 ring-1 ring-orange-500/20",
      return_approved: "text-cyan-700 bg-cyan-50 ring-1 ring-cyan-500/20",
    };
    return styles[normalized] || "text-slate-700 text-primary-600 ring-1 ring-slate-500/20";
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-primary-900 p-6 flex justify-between items-center rounded-t-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>

          <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight relative z-10">
            Retail Order <span className="text-primary-400">#{order.orderId}</span>
          </h2>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/10 rounded-xl p-2 transition relative z-10"
          >
            <X size={20} className="sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* BODY */}
        <div className="text-primary-600 p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-6">

          {/* CUSTOMER / STATUS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-wide font-medium mb-1">Customer</p>
              <p className="font-bold text-slate-800 text-base">{order.userName}</p>
              <p className="text-sm text-slate-500 break-all">{order.email}</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-wide font-medium mb-2">Status</p>
              <span
                className={`px-3 py-1 text-xs font-semibold rounded-full ring-inset ${getStatusStyle(order.status)}`}
              >
                {order.status?.toUpperCase()}
              </span>
            </div>
          </div>

          {/* ITEMS */}
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-800 mb-3 uppercase tracking-wide">Items</h3>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-3">
              {order.items?.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between border-b border-gray-50 pb-2 last:border-none last:pb-0"
                >
                  <span className="text-sm sm:text-base text-slate-700 font-medium">
                    {item.productTitle} <span className="text-slate-400 text-xs ml-1">(x{item.quantity})</span>
                  </span>
                  <span className="font-semibold text-slate-900 text-sm sm:text-base">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* TOTAL */}
          <div className="flex justify-between bg-slate-900 p-4 rounded-xl shadow-lg shadow-slate-900/10 items-center">
            <span className="text-white font-medium">Total Amount</span>
            <span className="text-primary-400 text-xl font-bold">
              ₹{order.orderSummary?.total?.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* FOOTER */}
        <div className="border-t border-gray-100 bg-white p-4 flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-100 rounded-xl font-bold text-slate-700 text-sm hover:bg-slate-200 transition-colors"
          >
            Close
          </button>

          <button
            onClick={() => {
              onClose();
              if (onNavigate) onNavigate("orders");
            }}
            className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 shadow-lg shadow-primary-600/20 transition-all hover:scale-[1.02]"
          >
            View All Orders
          </button>
        </div>
      </div>
    </div>
  );
};

// Main Dashboard Component - Fully Responsive
const AdminDashboard = ({ onNavigate, currentUser }) => {
  const userRole = currentUser?.role || 'admin';
  const isRestricted = ['vendor', 'staff'].includes(userRole);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    users: 0, products: 0, activeProducts: 0, pendingOrders: 0,
    totalOrders: 0, revenue: 0, lowStockCount: 0, totalRevenue: 0, avgOrder: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);

  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [staffMetrics, setStaffMetrics] = useState([]);

  const [fullOrders, setFullOrders] = useState([]);
  const [orderStats, setOrderStats] = useState([]);
  const [topProducts, setTopProducts] = useState([]);


  const [selectedOrder, setSelectedOrder] = useState(null);

  const [showAllOrders, setShowAllOrders] = useState(false);

  const [showLowStockProducts, setShowLowStockProducts] = useState(false);



  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const fetchUsers = isRestricted ? Promise.resolve([]) : getAllUsers();

      const [usersData, ordersData, productsData] = await Promise.all([
        fetchUsers,
        getAllOrders(),
        getAllProducts(),
      ]);

      setFullOrders(ordersData);

      // --- Calculate Staff Metrics ---
      const staffMap = {};
      const allStaffUsers = usersData.filter(u => ['staff'].includes(u.role));

      // Initialize with all staff users
      allStaffUsers.forEach(user => {
        staffMap[user._id] = {
          id: user._id,
          name: user.fullName || 'Unknown',
          role: user.role,
          total: 0,
          pending: 0,
          completed: 0
        };
      });

      const processAssignment = (order) => {
        if (order.assignedTo && order.assignedTo.staffId) {
          const { staffId, staffName } = order.assignedTo;

          if (!staffMap[staffId]) {
            staffMap[staffId] = {
              id: staffId,
              name: staffName || 'Unknown Staff',
              role: 'Staff',
              total: 0,
              pending: 0,
              completed: 0
            };
          }

          staffMap[staffId].total++;

          const status = order.status?.toLowerCase();
          const isPending = ['pending', 'confirmed', 'approved', 'processing', 'shipped', 'out_for_delivery', 'return_requested', 'return_approved'].includes(status);

          if (isPending) {
            staffMap[staffId].pending++;
          } else {
            staffMap[staffId].completed++;
          }
        }
      };

      ordersData.forEach(o => processAssignment(o));

      const calculatedStaffMetrics = Object.values(staffMap)
        .filter(s => s.role === 'staff' || s.role === 'Staff')
        .sort((a, b) => b.pending - a.pending);

      setStaffMetrics(calculatedStaffMetrics);
      // -------------------------------

      const productsListRaw = productsData.data || [];
      const seenByTitle = new Set();
      const productsList = productsListRaw.filter(p => {
        // Use Title as primary key for deduplication to prevent visual duplicates
        const title = (p.characteristics?.title || "").trim();
        const key = title || p._id;

        if (seenByTitle.has(key)) return false;

        seenByTitle.add(key);
        return true;
      });
      setAllProducts(productsList);
      const activeProducts = productsList.filter(p => p.status === 'active');

      const LOW_STOCK_THRESHOLD = 20;
      const lowStock = productsList.filter(p =>
        (p.inventory?.availableQuantity || 0) < LOW_STOCK_THRESHOLD
      );
      const deliveredOrders = ordersData.filter(o => o.status?.toLowerCase() === 'delivered');
      const pendingOrders = ordersData.filter(o => o.status?.toLowerCase() === 'pending').length;

      const totalRevenue = deliveredOrders.reduce((sum, order) => sum + (order.orderSummary?.total || 0), 0);

      setStats({
        users: usersData.filter(u => u.role === 'customer').length,
        products: productsList.length,
        activeProducts: activeProducts.length,

        pendingOrders,
        totalOrders: ordersData.length,
        deliveredOrders: deliveredOrders.length,

        revenue: totalRevenue,
        lowStockCount: lowStock.length,

        totalRevenue: totalRevenue,

        avgOrder:
          deliveredOrders.length > 0
            ? totalRevenue / deliveredOrders.length
            : 0,
      });

      const recent = ordersData
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4)
        .map(order => ({
          id: order.orderId,
          orderId: order.orderId,
          customer: order.userName || 'Unknown',
          email: order.email || '',
          total: order.orderSummary?.total || 0,
          status: order.status,
          date: order.createdAt,
        }));
      setRecentOrders(recent);

      const lowStockSorted = lowStock
        .sort((a, b) => (a.inventory?.availableQuantity || 0) - (b.inventory?.availableQuantity || 0))
        .slice(0, 3)
        .map(p => ({
          id: p._id,
          name: p.identifiers?.name || p.characteristics?.title || 'Unknown',
          stock: p.inventory?.availableQuantity || 0,
          threshold: p.inventory?.lowStockThreshold || LOW_STOCK_THRESHOLD,
        }));
      setLowStockProducts(lowStockSorted);

      // Calculate Order Status Distribution
      const statusCounts = {};
      ordersData.forEach(order => {
        const status = order.status?.toLowerCase() || 'pending';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });
      const pieData = Object.entries(statusCounts).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        key: name // original key for color mapping
      }));
      setOrderStats(pieData);

      // Calculate Top Selling Products
      const productSales = {};
      ordersData.forEach(order => {
        if (order.status !== 'cancelled' && order.status !== 'returned') {
          order.items?.forEach(item => {
            const id = item.productId || item.productTitle;
            if (!productSales[id]) {
              productSales[id] = {
                id,
                name: item.productTitle,
                sales: 0,
                revenue: 0,
                image: item.image || null
              };
            }
            productSales[id].sales += Number(item.quantity) || 0;
            productSales[id].revenue += (Number(item.price) || 0) * (Number(item.quantity) || 0);
          });
        }
      });
      const topProductsList = Object.values(productSales)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5);
      setTopProducts(topProductsList);

      setSalesData(generateMonthlySales(deliveredOrders));

    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const generateMonthlySales = (orders) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const monthlyData = {};

    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      monthlyData[months[monthIndex]] = { revenue: 0 };
    }

    orders.forEach(order => {
      const monthName = months[new Date(order.createdAt).getMonth()];
      if (monthlyData[monthName]) monthlyData[monthName].revenue += order.orderSummary?.total || 0;
    });

    return Object.entries(monthlyData).map(([month, data]) => ({
      month,
      sales: Math.round(data.revenue),
    }));
  };

  const getStatusStyle = (status) => {
    const normalized = status?.toLowerCase() || 'pending';
    const styles = {
      pending: "text-amber-700 bg-amber-50 ring-1 ring-inset ring-amber-600/20",
      confirmed: "text-blue-700 bg-blue-50 ring-1 ring-inset ring-blue-700/10",
      processing: "text-purple-700 bg-purple-50 ring-1 ring-inset ring-purple-700/10",
      shipped: "text-indigo-700 bg-indigo-50 ring-1 ring-inset ring-indigo-700/10",
      delivered: "text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-600/20",
      cancelled: "text-red-700 bg-red-50 ring-1 ring-inset ring-red-600/10",
      rejected: "text-red-700 bg-red-50 ring-1 ring-inset ring-red-600/10",
      returned: "text-slate-600 text-primary-600 ring-1 ring-inset ring-slate-500/10",
      return_requested: "text-orange-700 bg-orange-50 ring-1 ring-inset ring-orange-600/10",
      return_approved: "text-cyan-700 bg-cyan-50 ring-1 ring-inset ring-cyan-700/10",
    };
    return styles[normalized] || "text-slate-600 text-primary-600 ring-1 ring-inset ring-slate-500/10";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-slate-600 text-lg font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen text-primary-600 p-4 flex items-center justify-center">
        <div className="bg-white border border-red-100 rounded-2xl p-8 max-w-md w-full shadow-xl text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Error Loading Dashboard</h3>
          <p className="text-slate-600 mb-6">{error}</p>
          <button onClick={loadDashboardData} className="w-full px-6 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors shadow-lg shadow-red-500/30">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen text-primary-600 p-2 sm:p-4 md:p-6 lg:p-8">
        {/* Header Section - Premium & Responsive */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-3">

            {/* LEFT SIDE — Title + Mobile Refresh */}
            <div className="flex items-center justify-between w-full sm:w-auto gap-3">
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 leading-tight flex items-center gap-2 sm:gap-3">
                <div className="p-2 sm:p-3 bg-white rounded-2xl shadow-sm border border-slate-100 hidden sm:block">
                  <BarChart3 className="text-primary-600 w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <span>{isRestricted ? (userRole === 'vendor' ? 'Vendor Panel' : 'Staff Panel') : 'Admin Dashboard'}</span>
              </h1>

              {/* MOBILE Refresh only */}
              <button
                onClick={loadDashboardData}
                className="sm:hidden flex items-center justify-center px-3 py-2 bg-white text-primary-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* RIGHT SIDE — Desktop Refresh */}
            <button
              onClick={loadDashboardData}
              className="hidden sm:flex group items-center justify-center gap-2 px-5 py-2.5 bg-white text-primary-600 border border-primary-200 text-sm font-bold rounded-xl shadow-sm transition-all hover:bg-primary-50 hover:border-primary-300 hover:-translate-y-0.5"
            >
              <RefreshCw size={18} className={`transition-transform group-hover:rotate-180 duration-700 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Data</span>
            </button>
          </div>
          <p className="text-slate-500 mt-1 font-medium sm:ml-16">
            {isRestricted ? 'Manage your business operations efficiently' : 'Detailed overview of your business performance'}
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
          <div className="animate-fade-in-up" style={{ animationDelay: '0ms' }}>
            <KPICard
              title="Total Revenue"
              value={`₹${stats.totalRevenue.toLocaleString('en-IN')}`}
              subtitle={`${stats.deliveredOrders} orders delivered`}
              icon={IndianRupee}
              color="blue"
              trend={<TrendingUp size={14} />}
              trendValue="+12%"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <KPICard
              title="Pending Orders"
              value={stats.pendingOrders}
              subtitle={`${stats.totalOrders} total orders`}
              icon={ShoppingBag}
              color="amber"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <KPICard
              title="Active Products"
              value={stats.activeProducts}
              subtitle={`${stats.products} products available`}
              icon={Package}
              color="emerald"
              trend={stats.lowStockCount > 0 ? <AlertTriangle size={14} /> : null}
              trendValue={stats.lowStockCount > 0 ? `${stats.lowStockCount} Low` : ""}
            />
          </div>
          {!isRestricted && (
            <div className="animate-fade-in-up" style={{ animationDelay: '300ms' }}>
              <KPICard
                title="Registered Users"
                value={stats.users}
                subtitle="Total customers"
                icon={Users}
                color="violet"
              />
            </div>
          )}
        </div>

        {/* Charts and Content - Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Revenue Chart - Takes 2/3 on large screens */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-6 transition-all hover:shadow-premium flex flex-col min-w-0 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary-500" />
              Combined Revenue
            </h3>
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <RefreshCw className="animate-spin w-10 h-10 text-primary-600" />
              </div>
            ) : (
              <div className="w-full h-[320px]" style={{ minWidth: 200 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={200}>
                  <AreaChart data={salesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(value) => `₹${value / 1000}k`}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                      formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, "Revenue"]}
                    />
                    <Area type="monotone" dataKey="sales" stroke="#0ea5e9" strokeWidth={3} fill="url(#colorSales)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Order Status Distribution - Pie Chart */}
          <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-6 transition-all hover:shadow-premium flex flex-col overflow-hidden min-w-0 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary-500" />
              Order Status
            </h3>
            <div className="flex flex-col h-full">
              <div className="h-[220px] w-full" style={{ minWidth: 200 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={200}>
                  <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Pie
                      data={orderStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {orderStats.map((entry, index) => {
                        const COLORS = {
                          pending: '#f59e0b',
                          processing: '#a855f7',
                          shipped: '#6366f1',
                          delivered: '#10b981',
                          cancelled: '#ef4444',
                          returned: '#64748b'
                        };
                        return <Cell key={`cell-${index}`} fill={COLORS[entry.key?.toLowerCase()] || '#94a3b8'} />;
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Responsive Legend */}
              <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-1 px-2 pb-2">
                {orderStats.map((entry, index) => {
                  const COLORS = {
                    pending: '#f59e0b',
                    processing: '#a855f7',
                    shipped: '#6366f1',
                    delivered: '#10b981',
                    cancelled: '#ef4444',
                    returned: '#64748b'
                  };
                  const color = COLORS[entry.key?.toLowerCase()] || '#94a3b8';
                  if (entry.value === 0) return null; // Optional: Only show active statuses

                  return (
                    <div key={index} className="flex items-center gap-1.5 min-w-fit">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }}></span>
                      <span className="text-xs font-medium text-slate-600 capitalize">{entry.name}</span>
                      <span className="text-xs font-bold text-slate-800">({entry.value})</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Grid: Top Products & Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Top Selling Products */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-premium transition-all animate-fade-in-up" style={{ animationDelay: '600ms' }}>
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                Top Selling Products
              </h3>
            </div>
            <div className="p-0 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr className="bg-white">
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Product Name</th>
                    <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Units Sold</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Revenue Generated</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {topProducts.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="px-6 py-8 text-center text-slate-500 text-sm">
                        No sales data available yet.
                      </td>
                    </tr>
                  ) : (
                    topProducts.map((product, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-3 ${idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                              idx === 1 ? 'bg-gray-100 text-gray-700' :
                                idx === 2 ? 'bg-orange-100 text-orange-700' :
                                  'bg-slate-50 text-slate-500'
                              }`}>
                              {idx + 1}
                            </span>
                            <span className="text-sm font-semibold text-slate-700 line-clamp-1 max-w-[200px]" title={product.name}>
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                            {product.sales} units
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-slate-900">
                          ₹{product.revenue.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Low Stock Alerts - Takes 1/3 on large screens */}
          <div className={`lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col hover:shadow-premium transition-all animate-fade-in-up ${lowStockProducts.length < 3 ? 'self-start' : ''}`} style={{ animationDelay: '700ms' }}>
            <div className="bg-gradient-to-r from-red-50 to-orange-50 p-5 border-b border-red-100">
              <h3 className="text-lg font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle size={20} className="text-red-500" />
                <span>Low Stock Alerts</span>
              </h3>
              <p className="text-xs text-red-600 font-medium mt-1 ml-7">
                {stats.lowStockCount} product{stats.lowStockCount !== 1 ? 's' : ''} need attention
              </p>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 px-4">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle size={32} className="text-emerald-500" />
                </div>
                <p className="text-center text-slate-700 text-sm font-bold">All products well stocked!</p>
                <p className="text-center text-slate-400 text-xs mt-1">No items below threshold</p>
              </div>
            ) : (
              <div className="flex flex-col flex-1 p-5">
                {/* SHOW ONLY FIRST 3 ITEMS */}
                <div className="space-y-3">
                  {lowStockProducts.slice(0, 3).map((p, idx) => (
                    <div key={p.id || idx} className="border border-red-100 rounded-xl p-3 bg-red-50/50 hover:bg-white transition-colors flex justify-between items-center gap-3 group relative overflow-hidden">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-400 rounded-l-xl"></div>
                      <div className="flex-1 min-w-0 pl-2">
                        <p className="text-sm font-bold text-slate-800 truncate">{p.name}</p>

                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex-1 bg-red-200/50 rounded-full h-1.5 max-w-[80px]">
                            <div
                              className="bg-red-500 h-1.5 rounded-full transition-all"
                              style={{ width: `${Math.min((p.stock / p.threshold) * 100, 100)}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] font-bold text-red-600">{p.stock}/{p.threshold}</span>
                        </div>
                      </div>
                      <div className="flex-shrink-0 text-right bg-white p-2 rounded-lg shadow-sm">
                        <span className="text-sm font-bold text-red-600 block">{p.stock}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {stats.lowStockCount > 3 && (
                  <div className="mt-4 pt-3 border-t border-gray-100">
                    <p className="text-center text-xs text-slate-400 mb-2">+{stats.lowStockCount - 3} more items</p>
                  </div>
                )}

                {stats.lowStockCount > 0 && (
                  <button
                    onClick={() => setShowLowStockProducts(true)}
                    className="w-full mt-auto py-3 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors flex items-center justify-center gap-2 group"
                  >
                    <span>View All Alerts</span>
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            )}
          </div>

          {!isRestricted && (
            <div className="lg:col-span-3">
              <h2 className="text-lg font-accent font-bold text-slate-900 mb-4 flex items-center gap-2 px-1">
                <Users className="w-5 h-5 text-primary-600" />
                <span>Staff Workload & Performance</span>
              </h2>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-premium transition-all animate-fade-in-up" style={{ animationDelay: '800ms' }}>
                {staffMetrics.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <p className="text-sm">No staff assignments found.</p>
                  </div>
                ) : (
                  <div className="w-full overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead className="text-primary-600">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Staff Member</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider hidden md:table-cell">Role</th>
                          <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Active Tasks</th>
                          <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Completed</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider min-w-[180px]">Efficiency</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-50">
                        {staffMetrics.map((staff) => {
                          const completionRate = staff.total > 0 ? Math.round((staff.completed / staff.total) * 100) : 0;
                          return (
                            <tr key={staff.id} className="hover:text-primary-600/80 transition-colors group">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-4">
                                  <div className="flex-shrink-0 h-10 w-10">
                                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary-100 to-indigo-100 flex items-center justify-center text-primary-700 font-bold text-sm shadow-inner">
                                      {(staff.name || 'U').charAt(0).toUpperCase()}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-sm font-bold text-slate-900 group-hover:text-primary-600 transition-colors">{staff.name || 'Unknown Staff'}</div>
                                    <div className="text-xs text-slate-400 md:hidden">{staff.role}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                                <span className="px-3 py-1 inline-flex text-xs font-bold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                  {staff.role}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className="text-sm font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-lg border border-primary-100">
                                  {staff.pending}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-100">
                                  {staff.completed}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap align-middle">
                                <div className="w-full">
                                  <div className="flex items-center justify-between text-xs mb-1.5">
                                    <span className="font-bold text-slate-700">{completionRate}% Success</span>
                                  </div>
                                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden border border-gray-100">
                                    <div
                                      className={`h-full rounded-full transition-all duration-1000 ease-out ${completionRate >= 80 ? 'bg-emerald-500' : completionRate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                                      style={{ width: `${completionRate}%` }}
                                    ></div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recent Orders Table - Full Width */}
          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-premium transition-all animate-fade-in-up" style={{ animationDelay: '900ms' }}>

            {/* HEADER - Recent Orders */}
            <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/50 p-5">
              <h3 className="text-lg font-accent font-bold text-slate-800 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-primary-600" />
                <span>Recent Orders</span>
              </h3>
              <button
                onClick={() => setShowAllOrders(true)}
                className="text-sm font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1 transition-colors"
              >
                View All <ArrowRight size={16} />
              </button>
            </div>

            {/* BODY */}
            <div className="p-0">
              {loading ? (
                <div className="h-64 flex items-center justify-center">
                  <RefreshCw className="animate-spin w-8 h-8 text-primary-600" />
                </div>
              ) : recentOrders.length === 0 ? (
                <p className="text-center py-12 text-slate-500 text-sm">
                  No recent orders
                </p>
              ) : (
                <>
                  {/* MOBILE CARD VIEW (< 640px) */}
                  <div className="sm:hidden space-y-3 p-3 sm:p-4">
                    {recentOrders.map((order) => (
                      <div
                        key={order.id}
                        onClick={() => {
                          if (onNavigate) onNavigate("orders");
                          window.location.hash = `#admin/orders?id=${order.id}`;
                        }}
                        className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm cursor-pointer hover:border-primary-300 transition-all active:scale-[0.98]"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded">
                            #{order.id}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${getStatusStyle(order.status)}`}>
                            {order.status?.toUpperCase()}
                          </span>
                        </div>

                        <p className="text-sm text-slate-800 font-bold mb-1">
                          {order.customer}
                        </p>

                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-50">
                          <span className="text-xs text-slate-500">Total Amount</span>
                          <span className="text-sm font-bold text-slate-900">
                            ₹{order.total.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* DESKTOP TABLE VIEW (≥ 640px) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead>
                        <tr className="text-primary-600 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                          <th className="px-6 py-4">Order ID</th>
                          <th className="px-6 py-4">Customer</th>
                          <th className="px-6 py-4 text-right">Total</th>
                          <th className="px-6 py-4 text-center">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-50 bg-white">
                        {recentOrders.map((order) => (
                          <tr
                            key={order.id}
                            onClick={() => {
                              if (onNavigate) onNavigate("orders");
                              window.location.hash = `#admin/orders?id=${order.id}`;
                            }}
                            className="hover:bg-slate-50 transition-colors cursor-pointer group"
                          >
                            <td className="px-6 py-4 text-sm font-medium text-primary-600 whitespace-nowrap group-hover:underline cursor-pointer">
                              #{order.id}
                            </td>

                            <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                              {order.customer}
                            </td>

                            <td className="px-6 py-4 text-sm text-right font-bold text-slate-900 whitespace-nowrap">
                              ₹{order.total.toLocaleString('en-IN')}
                            </td>

                            <td className="px-6 py-4 text-center">
                              <span className={`px-3 py-1 inline-flex text-xs font-bold rounded-full ${getStatusStyle(order.status)}`}>
                                {order.status?.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-4 bg-gray-50/30 border-t border-gray-100 sm:hidden">
                    <button
                      onClick={() => setShowAllOrders(true)}
                      className="w-full py-3 text-center text-sm font-bold text-white bg-primary-600 rounded-xl shadow-lg shadow-primary-500/30 transition-all active:scale-95"
                    >
                      View All Orders
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Modals */}
      {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} onNavigate={onNavigate} />}
      {showAllOrders && <AllOrdersModal orders={fullOrders} onClose={() => setShowAllOrders(false)} onNavigate={onNavigate} />}

      {showLowStockProducts && <LowStockProductsModal products={allProducts} onClose={() => setShowLowStockProducts(false)} />}
    </>
  );
};

export default AdminDashboard;