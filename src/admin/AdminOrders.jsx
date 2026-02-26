import React, { useEffect, useState, useMemo } from "react";
import {
  PackageSearch,
  Search,
  CheckCircle,
  Package,
  Truck,
  XCircle,
  ChevronDown,
  User,
  Mail,
  Calendar,
  IndianRupee,
  Eye,
  RefreshCw,
  UserPlus,
  UserMinus,
  AlertCircle,
  Building2,
  AlertTriangle,
  Clock,
  MapPin,
  CreditCard,
  Phone,
  Banknote,
  Filter,
  Download,
  Info,
} from "lucide-react";
import {
  getAllOrders,
  updateOrderStatus,
  getStaffMembers,
  assignOrderToStaff,
  unassignOrder,
  getMyAssignedOrders,
  getProductDetails,
  processReplacementOrder
} from "../api/admin.js";
import { createLog } from "../api/logs.js";

import { API_BASE_URL } from "../api/product.js";
import Pagination from "./Pagination.jsx";
import { useToast } from "../context/ToastContext";
import { useModal } from "../context/ModalContext";
import { exportToCSV as downloadCSV } from "../utils/export";

// Admin Orders Component
// Premium Assignment Modal
const AssignmentModal = ({ order, staffMembers, onClose, onAssign, onUnassign, isAssigning }) => {
  const [selectedStaff, setSelectedStaff] = useState(order.assignedTo?.staffId || '');
  const isAssigned = !!order.assignedTo?.staffId;

  return (
    <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up border border-white/20" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-primary-900 p-5 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none"></div>
          <h3 className="text-lg font-bold flex items-center gap-2 relative z-10">
            <UserPlus className="w-5 h-5 text-primary-400" />
            Order Assignment
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white hover:bg-white/10 rounded-xl p-2 transition-all relative z-10">
            <XCircle size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 text-primary-600">
          <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 uppercase font-medium">Order ID</span>
              <span className="font-mono font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded text-sm">#{order.orderId}</span>
            </div>
          </div>

          {/* Current Assignment */}
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <p className="text-xs text-slate-500 uppercase font-bold mb-2">Current Assignee</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">
                {(order.assignedTo?.staffName || '?').charAt(0)}
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">
                  {order.assignedTo?.staffName || 'Unassigned'}
                </p>
                <p className="text-xs text-slate-400">Staff Member</p>
              </div>
            </div>
          </div>

          {/* Staff Dropdown */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
              Select Staff to Information
            </label>
            <div className="relative">
              <select
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
                className="w-full pl-4 pr-10 py-3 text-sm rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 appearance-none bg-white font-medium text-slate-700 shadow-sm transition-all cursor-pointer hover:border-primary-300"
                disabled={isAssigning}
              >
                <option value="">-- Select Staff Member --</option>
                {staffMembers.map(staff => (
                  <option key={staff._id} value={staff._id}>
                    {staff.fullName} ({staff.role})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 pt-2">
            <button
              onClick={() => onAssign(selectedStaff)}
              disabled={!selectedStaff || isAssigning}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2
                ${selectedStaff && !isAssigning
                  ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-primary-500/30'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'}`}
            >
              <UserPlus size={18} />
              {isAssigning ? 'Assigning...' : (isAssigned ? 'Reassign Order' : 'Assign Order')}
            </button>

            {isAssigned && (
              <button
                onClick={onUnassign}
                disabled={isAssigning}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 border border-red-100
                  ${!isAssigning
                    ? 'bg-red-50 text-red-600 hover:bg-red-100'
                    : 'text-gray-300 cursor-not-allowed'}`}
              >
                <UserMinus size={18} />
                {isAssigning ? 'Unassigning...' : 'Remove Assignment'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};




// Premium Refund Modal
const RefundModal = ({ order, onClose, onSubmit, isProcessing }) => {
  const [amount, setAmount] = useState(order.orderSummary.total);
  const [method, setMethod] = useState(order.paymentMethod === 'cod' ? "Bank Transfer" : "UPI");
  const [transactionId, setTransactionId] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ amount: Number(amount), method, transactionId, notes });
  };

  return (
    <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex justify-center items-center z-[60] p-4" onClick={(e) => e.stopPropagation()}>
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up border border-white/20">
        {/* Modal Header */}
        <div className="bg-primary-900 p-5 rounded-t-2xl text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -ml-10 -mt-10 pointer-events-none"></div>

          <h3 className="text-lg font-bold flex items-center gap-3 relative z-10">
            <div className="p-2 bg-white/10 rounded-lg">
              <IndianRupee className="w-5 h-5 text-green-400" />
            </div>
            Process Refund
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white hover:bg-white/10 rounded-xl p-2 transition-colors relative z-10">
            <XCircle size={22} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-primary-600">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Refund Amount</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold group-focus-within:text-primary-600 transition-colors">₹</span>
              <input
                type="number"
                required
                min="0"
                max={order.orderSummary.total}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-bold text-slate-800 bg-white shadow-sm"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1.5 font-medium ml-1">
              Max refundable: <span className="text-slate-600">₹{order.orderSummary.total}</span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Refund Method</label>
            <div className="relative">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all appearance-none bg-white font-medium text-slate-700 shadow-sm cursor-pointer"
              >
                <option value="UPI">UPI / Original Payment Method</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                <option value="Store Credit">Store Wallet / Credit</option>
                <option value="Cash">Cash (In-Store)</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
              {method.includes("UPI") ? "UPI Reference ID" : "Transaction ID / Ref No"}
            </label>
            <input
              type="text"
              required={!method.includes("Cash")}
              placeholder="e.g. 123456789012"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all bg-white font-medium text-slate-800 shadow-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Notes (Optional)</label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all bg-white text-sm shadow-sm"
              placeholder="Reason for refund..."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-gray-200 bg-white rounded-xl text-slate-600 font-bold hover:text-primary-600 transition-colors shadow-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 disabled:opacity-70 flex justify-center items-center gap-2 transition-all shadow-lg shadow-primary-500/30 transform active:scale-95"
            >
              {isProcessing ? <RefreshCw className="animate-spin w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
              Confirm Refund
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Premium Status Confirmation Modal
const StatusUpdateConfirmationModal = ({ order, newStatus, onClose, onConfirm, isProcessing }) => {
  if (!order || !newStatus) return null;

  const getStatusColor = (status) => {
    const s = status?.toLowerCase();
    if (['confirmed'].includes(s)) return 'text-blue-600 bg-blue-50 border-blue-200 ring-blue-500/20';
    if (['pending', 'processing'].includes(s)) return 'text-amber-600 bg-amber-50 border-amber-200 ring-amber-500/20';
    if (['shipped', 'out_for_delivery'].includes(s)) return 'text-primary-600 bg-primary-50 border-primary-200 ring-primary-500/20';
    if (['delivered', 'replaced'].includes(s)) return 'text-emerald-600 bg-emerald-50 border-emerald-200 ring-emerald-500/20';
    if (['cancelled', 'returned', 'rejected', 'return_rejected'].includes(s)) return 'text-red-600 bg-red-50 border-red-200 ring-red-500/20';
    if (s === 'return_eligible') return 'text-blue-600 bg-blue-50 border-blue-200 ring-blue-500/20';
    return 'text-slate-600 text-primary-600 border-slate-200 ring-slate-500/20';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'shipped':
      case 'replacement_shipped': return <Truck className="w-5 h-5" />;
      case 'delivered':
      case 'replaced': return <CheckCircle className="w-5 h-5" />;
      case 'out_for_delivery':
      case 'replacement_out_for_delivery': return <Package className="w-5 h-5" />;
      case 'cancelled': return <XCircle className="w-5 h-5" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  const formatStatus = (s) => s.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4" onClick={(e) => e.stopPropagation()}>
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up border border-white/20">
        {/* Header */}
        <div className="bg-primary-900 p-5 text-white flex justify-between items-center relative">
          <h3 className="text-lg font-bold flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            Confirm Update
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white hover:bg-white/10 rounded-xl p-2 transition-colors">
            <XCircle size={22} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-primary-600">
          <p className="text-slate-600 text-sm leading-relaxed text-center font-medium">
            Are you sure you want to update the status for order <br />
            <span className="font-bold text-slate-900 text-base">#{order.orderId}</span>?
          </p>

          <div className="flex flex-col items-center gap-3 py-2">
            <div className={`px-4 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 ring-1 ring-inset w-full justify-center ${getStatusColor(order.status)}`}>
              {formatStatus(order.status)}
            </div>
            <div className="text-slate-400">
              <ChevronDown className="w-5 h-5" />
            </div>
            <div className={`px-4 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 ring-1 ring-inset w-full justify-center shadow-sm ${getStatusColor(newStatus)}`}>
              {getStatusIcon(newStatus)}
              {formatStatus(newStatus)}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 bg-white border-t border-gray-100 flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-slate-600 font-bold hover:text-primary-600 transition-colors shadow-sm"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isProcessing}
            className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/30 flex items-center justify-center gap-2 active:scale-95"
          >
            {isProcessing ? <RefreshCw className="animate-spin w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};
const OrderDetailsModal = ({ order, onClose, updateStatus, processReplacement, currentUser, API_BASE_URL, setShowAssignmentModal, setSelectedOrder, setShowOrderDetails }) => {
  const { confirm } = useModal();
  const [showSecondReturnConfirm, setShowSecondReturnConfirm] = useState(false);
  const [itemsWithImages, setItemsWithImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(true);
  const [isProcessingReplacement, setIsProcessingReplacement] = useState(false);

  const [isProcessingRefund, setIsProcessingRefund] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);

  // Helper to format currency
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return "N/A";
    return `₹${Number(amount).toLocaleString("en-IN")}`;
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    try {
      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Invalid Date";
    }
  };

  const getStatusBadge = (status) => {
    const s = status?.toLowerCase() || "pending";
    const colors = {
      pending: "bg-yellow-100 text-yellow-700 border border-yellow-300",
      confirmed: "bg-primary-100 text-primary-700 border border-primary-300",
      processing: "bg-purple-100 text-purple-700 border border-purple-300",
      shipped: "bg-primary-100 text-primary-700 border border-primary-300",
      replacement_shipped: "bg-primary-100 text-primary-700 border border-primary-300",
      out_for_delivery: "bg-primary-100 text-primary-700 border border-primary-400 font-bold",
      replacement_out_for_delivery: "bg-primary-100 text-primary-700 border border-primary-400 font-bold",
      delivered: "bg-green-100 text-green-700 border border-green-300",
      replaced: "bg-green-100 text-green-700 border border-green-300",
      cancelled: "bg-red-100 text-red-700 border border-red-300",
      returned: "bg-gray-100 text-gray-700 border border-gray-300",
      return_requested: "bg-orange-100 text-orange-700 border border-orange-300 animate-pulse",
      return_approved: "bg-primary-100 text-primary-700 border border-primary-300",
      return_rejected: "bg-red-50 text-red-600 border border-red-200",
      return_eligible: "bg-blue-50 text-blue-600 border border-blue-200",
      refunded: "bg-green-100 text-green-700 border border-green-300",
    };

    // Format status text
    const formatText = (text) => text.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

    return (
      <span className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs rounded-full font-semibold whitespace-nowrap ${colors[s]}`}>
        {formatText(s)}
      </span>
    );
  };

  const getTotal = (order) => order?.orderSummary?.total || 0;

  useEffect(() => {
    const fetchProductImages = async () => {
      if (!order?.items || order.items.length === 0) {
        setLoadingImages(false);
        return;
      }

      setLoadingImages(true);

      try {
        const itemsWithImageData = await Promise.all(
          order.items.map(async (item) => {
            try {
              let productDetails = null;

              // Try getting product details to fetch the latest image
              // Try getting product details to fetch the latest image
              if (item.productId && item.category) {
                try {
                  productDetails = await getProductDetails(
                    item.productId,
                    item.category.toLowerCase()
                  );
                } catch (err) {
                  // Silently fail if product specific fetch fails
                  // console.warn("Failed to fetch product details:", err);
                }
              }

              let imageUrl = null;
              if (productDetails) {
                const productData = productDetails.product || productDetails;

                imageUrl =
                  productData?.characteristics?.images?.primary?.[0] ||
                  productData?.characteristics?.["image-url"] ||
                  productData?.characteristics?.imageUrl ||
                  productData?.identifiers?.["image-url"] ||
                  productData?.identifiers?.imageUrl ||
                  productData?.imageUrl ||
                  item.imageUrl ||
                  null;
              } else {
                imageUrl = item.imageUrl || null;
              }

              return { ...item, imageUrl };
            } catch {
              return { ...item, imageUrl: item.imageUrl || null };
            }
          })
        );

        setItemsWithImages(itemsWithImageData);
      } catch {
        setItemsWithImages(order.items.map((i) => ({ ...i, imageUrl: i.imageUrl })));
      } finally {
        setLoadingImages(false);
      }
    };

    fetchProductImages();
  }, [order]);

  if (!order) return null;

  const isStaff = currentUser?.role === 'staff';
  const placeholderImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%23e5e7eb'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='24' fill='%239ca3af'%3E?%3C/text%3E%3C/svg%3E";

  return (
    <div
      className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[90vh] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER - Unified Premium Style (Matches AdminOrders1 structure but with Primary theme) */}
        <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
          <div className="flex justify-between items-start gap-3 relative z-10">
            <div className="flex-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-bold text-white">Order Details</h3>
              <p className="text-slate-300 text-sm truncate flex items-center gap-2">
                Order ID: {order.orderId}
              </p>
            </div>

            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition"
            >
              <XCircle size={26} />
            </button>
          </div>
        </div>

        {/* BODY - Exact matches AdminOrders1 structure */}
        <div className="p-3 xs:p-5 bg-gray-50 space-y-4 xs:space-y-6 overflow-y-auto flex-1 custom-scrollbar">

          {/* Customer Information */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
              <User className="w-5 h-5 text-primary-600" />
              Customer Information
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Full Name</p>
                <p className="font-semibold text-slate-900 break-words">
                  {order.billingAddress?.fullName || order.shippingAddress?.fullName || order.userName}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Email</p>
                <p className="font-semibold text-slate-900 break-all">
                  {order.billingAddress?.email || order.shippingAddress?.email || order.email}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Phone</p>
                <p className="font-semibold text-slate-900">
                  {order.billingAddress?.phone || order.shippingAddress?.phone || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">User ID</p>
                <p className="font-semibold text-slate-900 break-all font-mono text-xs">
                  {order.userId}
                </p>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
              <MapPin className="w-5 h-5 text-primary-600" />
              Shipping Address
            </h4>

            {order.shippingAddress ? (
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-slate-500">Full Name</p>
                  <p className="font-semibold text-slate-900 break-words">
                    {order.shippingAddress.fullName}
                  </p>
                </div>

                {order.shippingAddress.phone && (
                  <div>
                    <p className="text-slate-500">Phone</p>
                    <p className="font-semibold text-slate-900">
                      {order.shippingAddress.phone}
                    </p>
                  </div>
                )}

                {order.shippingAddress.email && (
                  <div>
                    <p className="text-slate-500">Email</p>
                    <p className="font-semibold text-slate-900 break-all">
                      {order.shippingAddress.email}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-slate-500">Address</p>
                  <p className="font-semibold text-slate-900 leading-relaxed">
                    {order.shippingAddress.address},
                    {order.shippingAddress.city && ` ${order.shippingAddress.city},`}
                    {order.shippingAddress.district && ` ${order.shippingAddress.district},`}
                  </p>

                  <p className="font-semibold text-slate-900">
                    {order.shippingAddress.state}
                    {order.shippingAddress.pincode && ` - ${order.shippingAddress.pincode}`}
                    {order.shippingAddress.zipCode && ` - ${order.shippingAddress.zipCode}`}
                  </p>
                </div>

                {order.shippingAddress.label && (
                  <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-primary-50 text-primary-700 mt-1 uppercase">
                    {order.shippingAddress.label}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">
                No shipping address available
              </p>
            )}
          </div>

          {/* Company Details if applicable */}

          {(order.orderType === 'bulk' || order.orderType === 'business_bulk' || order.shippingAddress?.companyName || order.billingAddress?.companyName || order.companyProfile?.companyName) && (
            <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <Building2 className="w-5 h-5 text-primary-600" />
                Company Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Company Name</p>
                  <p className="font-semibold text-slate-900">
                    {order.shippingAddress?.companyName ||
                      order.companyProfile?.companyName ||
                      order.billingAddress?.companyName ||
                      order.companyName ||
                      order.companyDetails?.companyName ||
                      order.shippingAddress?.company_name ||
                      order.shippingAddress?.company ||
                      order.businessName ||
                      "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">GST Number</p>
                  <p className="font-mono font-semibold text-slate-900">
                    {order.shippingAddress?.gstNumber ||
                      order.companyProfile?.gstNumber ||
                      order.shippingAddress?.companyGst ||
                      order.billingAddress?.gstNumber ||
                      order.billingAddress?.companyGst ||
                      order.gstNumber ||
                      order.companyGst ||
                      order.companyDetails?.gstNumber ||
                      order.shippingAddress?.gst_number ||
                      order.shippingAddress?.gst ||
                      "N/A"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Order Status */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
              <PackageSearch className="w-5 h-5 text-primary-600" />
              Order Status
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 mb-1">Status</p>
                {getStatusBadge(order.status)}
                {order.status === 'cancelled' && (
                  <div className="mt-3 p-2 bg-red-50 rounded-lg border border-red-100 animate-fade-in">
                    <p className="text-red-800 text-xs font-bold mb-1">Cancellation Reason</p>
                    <p className="text-red-600 text-xs leading-relaxed">
                      {order.cancellationReason || "No reason provided"}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-slate-500">Order Date</p>
                <p className="font-semibold text-slate-900">
                  {formatDate(order.createdAt)}
                </p>
              </div>
            </div>
          </div>

          {/* Assignment Section */}
          {!isStaff && (
            <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <UserPlus className="w-5 h-5 text-primary-600" />
                Order Assignment
              </h4>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-slate-500">Assigned To</p>
                  <p className="font-semibold text-slate-900 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${order.assignedTo?.staffName ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                    {order.assignedTo?.staffName || "Unassigned"}
                  </p>
                </div>

                {(order.status === "pending" || order.status === "confirmed" || order.status === "return_approved") && (
                  <button
                    className="w-full px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center justify-center gap-2 transition-colors font-medium"
                    onClick={() => {
                      setShowOrderDetails(false);
                      setShowAssignmentModal(true);
                      setSelectedOrder(order);
                    }}
                  >
                    <UserPlus size={18} />
                    Assign Staff
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Return Request Details */}
          {order.status === 'return_requested' && (
            <div className="bg-orange-50 rounded-lg p-4 shadow-sm border border-orange-200">
              <h4 className="font-bold text-orange-800 mb-3 flex items-center gap-2 text-base">
                <RefreshCw className="w-5 h-5" />
                Return Request Details
              </h4>

              <div className="space-y-3">
                <p className="text-orange-700/80 text-sm">Return Reason</p>
                <p className="font-medium text-orange-900">{order.returnedReason}</p>
              </div>

              {order.returnType && (
                <div className="mt-3">
                  <p className="text-orange-700/80 text-sm">Request Type</p>
                  <p className="font-medium text-orange-900 capitalize">{order.returnType}</p>
                </div>
              )}

              {order.returnPhotos && order.returnPhotos.length > 0 && (
                <div className="mt-3">
                  <p className="text-orange-700/80 text-sm mb-2 font-semibold">
                    📸 Attached Return Proof Photos ({order.returnPhotos.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {order.returnPhotos.map((photo, idx) => (
                      <a
                        key={idx}
                        href={`${API_BASE_URL}${photo}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block group relative"
                      >
                        <img
                          src={`${API_BASE_URL}${photo}`}
                          alt={`Return Proof ${idx + 1}`}
                          className="w-full h-32 object-cover rounded-lg border-2 border-orange-200 hover:border-orange-400 transition-all shadow-md group-hover:shadow-xl group-hover:scale-105"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = placeholderImage;
                          }}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-all flex items-center justify-center">
                          <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}



              {['superadmin', 'admin', 'manager'].includes(currentUser?.role) && (
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => updateStatus(order, 'return_approved')}
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} />
                    Approve
                  </button>
                  <button
                    onClick={() => updateStatus(order, 'return_rejected')}
                    className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <XCircle size={18} />
                    Reject
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ✅ Return History Section - Always Visible */}
          {order.returnHistory && order.returnHistory.length > 0 && (
            <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100 mb-4">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <Clock className="w-5 h-5 text-orange-600" />
                Return History
              </h4>
              <div className="space-y-3">
                {order.returnHistory.map((history, idx) => {
                  const getOrdinal = (n) => {
                    const s = ["th", "st", "nd", "rd"];
                    const v = n % 100;
                    return n + (s[(v - 20) % 10] || s[v] || s[0]);
                  };

                  // Use recorded count or calculate index based
                  const count = history.count || (idx + 1);

                  return (
                    <div key={idx} className="bg-orange-50 p-3 rounded-lg border border-orange-100">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-orange-900 text-xs uppercase tracking-wide">
                          {getOrdinal(count)} Return
                        </span>
                        <span className="text-[10px] text-orange-600 font-medium">
                          {formatDate(history.date)}
                        </span>
                      </div>
                      <p className="text-orange-800 text-sm mt-1">{history.reason}</p>
                      {history.returnType && (
                        <div className="flex gap-2 mt-2">
                          <span className="inline-block text-[10px] bg-white text-orange-700 px-1.5 py-0.5 rounded border border-orange-200 capitalize shadow-sm">
                            {history.returnType}
                          </span>
                        </div>
                      )}
                      {history.photos && history.photos.length > 0 && (
                        <div className="flex gap-2 mt-2 pt-2 border-t border-orange-200/50 overflow-x-auto pb-1">
                          {history.photos.map((photo, pIdx) => (
                            <a
                              key={pIdx}
                              href={`${API_BASE_URL}${photo}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block flex-shrink-0"
                            >
                              <img src={`${API_BASE_URL}${photo}`} className="w-10 h-10 object-cover rounded border border-orange-200" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Return Approved Actions */}
          {order.status === 'return_approved' && (
            <div className="bg-primary-50 rounded-lg p-4 shadow-sm border border-primary-200 mb-4">
              <h4 className="font-bold text-primary-800 mb-3 flex items-center gap-2 text-base">
                <Truck className="w-5 h-5" />
                Return Processing
              </h4>
              <p className="text-primary-700/80 text-sm mb-4">
                This return request has been approved and is ready for pickup/verification.
                {order.assignedTo?.staffName
                  ? ` Assigned to: ${order.assignedTo.staffName}`
                  : " Please assign a staff member."}
              </p>

              <div className="flex gap-3">
                {order.returnType === 'replacement' ? (
                  <button
                    onClick={() => updateStatus(order, 'returned')}
                    className="w-full bg-primary-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} />
                    Confirm Return Received
                  </button>
                ) : (
                  <button
                    onClick={() => updateStatus(order, 'returned')}
                    className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} />
                    Confirm Return & Restore Inventory
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Refund/Replacement Processing */}
          {order.status === 'returned' && (
            <div className="bg-primary-50 rounded-lg p-4 shadow-sm border border-primary-200 mb-4">
              <h4 className="font-bold text-primary-800 mb-3 flex items-center gap-2 text-base">
                <RefreshCw className="w-5 h-5" />
                Replacement Processing
              </h4>
              <p className="text-primary-700/80 text-sm mb-4">
                The item has been returned. Please confirm the replacement dispatch.
              </p>

              <button
                onClick={() => updateStatus(order, 'replacement_shipped')}
                className="w-full bg-primary-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Truck size={18} />
                Confirm Replacement Shipped
              </button>
            </div>
          )}

          {/* Replacement Processing Pipeline */}
          {(order.status === 'replacement_shipped' || order.status === 'replacement_out_for_delivery') && (
            <div className="bg-primary-50 rounded-lg p-4 shadow-sm border border-primary-200 mb-4">
              <h4 className="font-bold text-primary-800 mb-3 flex items-center gap-2 text-base">
                <RefreshCw className="w-5 h-5" />
                Replacement In Progress
              </h4>
              <p className="text-primary-700/80 text-sm mb-4">
                {order.status === 'replacement_shipped' ? 'Replacement has been shipped. Mark as Out for Delivery when ready.' : 'Replacement is out for delivery. Mark as Replaced/Delivered when done.'}
              </p>

              {order.status === 'replacement_shipped' ? (
                <button
                  onClick={() => updateStatus(order, 'replacement_out_for_delivery')}
                  className="w-full bg-primary-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <Package size={18} />
                  Mark Out for Delivery
                </button>
              ) : (
                <button
                  onClick={() => updateStatus(order, 'replaced')}
                  className="w-full bg-green-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <CheckCircle size={18} />
                  Mark as Replaced
                </button>
              )}
            </div>
          )}

          {/* Refund Completed Details */}
          {order.status === 'refunded' && order.refundDetails && (
            <div className="bg-primary-50 rounded-lg p-4 shadow-sm border border-primary-200 mb-4">
              <h4 className="font-bold text-primary-800 mb-3 flex items-center gap-2 text-base">
                <CheckCircle className="w-5 h-5" />
                Refund Completed
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-primary-700/80">Amount Refunded</p>
                  <p className="font-bold text-primary-900 text-lg">{formatCurrency(order.refundDetails.amount)}</p>
                </div>
                <div>
                  <p className="text-primary-700/80">Refund Date</p>
                  <p className="font-semibold text-primary-900">{formatDate(order.refundDetails.processedAt)}</p>
                </div>
                <div>
                  <p className="text-primary-700/80">Payment Method</p>
                  <p className="font-semibold text-primary-900">{order.refundDetails.method}</p>
                </div>
                <div>
                  <p className="text-primary-700/80">Transaction ID</p>
                  <p className="font-semibold text-primary-900 font-mono">{order.refundDetails.transactionId}</p>
                </div>
                {order.refundDetails.notes && (
                  <div className="col-span-1 sm:col-span-2 mt-2 pt-2 border-t border-primary-200">
                    <p className="text-primary-700/80">Notes</p>
                    <p className="text-primary-900 italic">"{order.refundDetails.notes}"</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Order Items */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-100">
            <h4 className="font-bold text-slate-900 mb-3 text-base">
              Order Items ({order.items.length})
            </h4>

            {loadingImages ? (
              <div className="flex justify-center py-6">
                <div className="animate-spin h-8 w-8 border-b-2 border-primary-600 rounded-full"></div>
              </div>
            ) : (
              <div className="space-y-3">
                {itemsWithImages.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 border border-gray-100">
                    <img
                      src={item.imageUrl || placeholderImage}
                      className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                      onError={(e) => { e.target.onerror = null; e.target.src = placeholderImage; }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold line-clamp-2 text-sm text-slate-900">
                        {item.productTitle}
                      </p>
                      <p className="text-slate-500 text-xs mt-1">
                        Qty: {item.quantity} {item.variant && `• ${item.variant}`}
                      </p>
                    </div>
                    <p className="font-bold text-primary-700">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-gradient-to-br from-slate-50 to-primary-50 rounded-lg p-4 border border-slate-200">
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              Order Summary
            </h4>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-semibold text-slate-900">{formatCurrency(order.orderSummary.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Shipping</span>
                <span className="font-semibold text-slate-900">{formatCurrency(order.orderSummary.shipping)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tax</span>
                <span className="font-semibold text-slate-900">{formatCurrency(order.orderSummary.tax)}</span>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200 mt-2">
                <span className="font-bold text-slate-900">Total</span>
                <div className="text-right">
                  <span className="font-bold text-emerald-700 text-lg block">{formatCurrency(getTotal(order))}</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">{order.paymentMethod}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {(order.status === "pending" || order.status === "confirmed") && (
              <button
                onClick={() => updateStatus(order, "processing")}
                className="flex-1 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2 font-medium"
              >
                <Package size={18} />
                Mark as Processing
              </button>
            )}

            {order.status === "processing" && (
              <button
                onClick={() => updateStatus(order, "shipped")}
                className="flex-1 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center justify-center gap-2 font-medium"
              >
                <Truck size={18} />
                Mark as Shipped
              </button>
            )}

            {order.status === "shipped" && (
              <button
                onClick={() => updateStatus(order, "out_for_delivery")}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 font-medium"
              >
                <Package size={18} />
                Mark as Out For Delivery
              </button>
            )}

            {order.status === "out_for_delivery" && (
              <button
                onClick={() => updateStatus(order, "delivered")}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2 font-medium"
              >
                <CheckCircle size={18} />
                Mark as Delivered
              </button>
            )}

            {/* Special Admin Override: Approve Second Return */}
            {/* Special Admin Override: Issue with Replacement */}
            {/* Show if status is 'replaced' OR 'delivered' (if it's a subsequent return cycle) AND return count is less than 3 */}
            {(order.status === "replaced" || (order.status === "delivered" && (order.returnCount > 0 || (order.returnHistory && order.returnHistory.length > 0)))) && (Number(order.returnCount) || (order.returnHistory?.length || 0)) < 3 && (
              <div className="relative flex-1">
                {(() => {
                  const currentCount = order.returnCount ? parseInt(order.returnCount, 10) : (order.returnHistory?.length || 0);
                  // If status is replaced/delivered, we are authorizing the NEXT return
                  // E.g. If count is 1 (1st return done), we are authorizing the 2nd.
                  // If count is 0 (legacy), default to authorizing 2nd.
                  const nextReturnCount = currentCount > 0 ? currentCount + 1 : 2;

                  const getOrdinal = (n) => {
                    const s = ["th", "st", "nd", "rd"];
                    const v = n % 100;
                    return n + (s[(v - 20) % 10] || s[v] || s[0]);
                  };

                  return (
                    <>
                      <button
                        onClick={() => setShowSecondReturnConfirm(true)}
                        className="w-full py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 flex items-center justify-center gap-2 font-medium shadow-sm transition-all active:scale-95"
                      >
                        <RefreshCw size={18} />
                        Issue with Replacement
                      </button>

                      {/* Custom Confirmation Popover */}
                      {showSecondReturnConfirm && (
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-xl shadow-xl border border-blue-200 p-4 z-50 animate-fade-in-up w-64 sm:w-72">
                          <div className="flex items-start gap-3 mb-3">
                            <div className="p-2 bg-blue-100 rounded-lg text-blue-600 shrink-0">
                              <Info size={18} />
                            </div>
                            <div>
                              <h4 className="font-bold text-gray-900 text-sm">Authorize New Return?</h4>
                              <p className="text-xs text-blue-700 font-bold mt-1">
                                Authorizing {getOrdinal(nextReturnCount)} Return
                              </p>
                              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                This will allow the customer to submit a new return request with proof for this item.
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setShowSecondReturnConfirm(false)}
                              className="flex-1 py-2 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                updateStatus(order, "return_eligible");
                                setShowSecondReturnConfirm(false);
                              }}
                              className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
                            >
                              Confirm
                            </button>
                          </div>
                          {/* Arrow */}
                          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-b border-r border-blue-200 transform rotate-45"></div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>

        </div>
      </div>

      {showRefundModal && (
        <RefundModal
          order={order}
          onClose={() => setShowRefundModal(false)}
          isProcessing={isProcessingRefund}
          onSubmit={async (data) => {
            setIsProcessingRefund(true);
            await updateStatus(order, 'refunded', data, true);
            setIsProcessingRefund(false);
            setShowRefundModal(false);
          }}
        />
      )}
    </div>
  );
};

const AdminOrders = ({ currentUser }) => {
  const { success, error: toastError } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [staffMembers, setStaffMembers] = useState([]);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  // Status Update Confirmation State
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const isStaff = currentUser?.role === 'staff';
  const ITEMS_PER_PAGE = 10;

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = isStaff ? await getMyAssignedOrders() : await getAllOrders();

      // Handle different response structures
      if (isStaff) {
        // Staff API returns { success: true, orders: [...] }
        setOrders(Array.isArray(response?.orders) ? response.orders : []);
      } else {
        // Admin API returns array directly
        setOrders(Array.isArray(response) ? response : []);
      }
    } catch (err) {
      setError(err.message || "Failed to load orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStaffMembers = async () => {
    if (isStaff) return;
    try {
      const response = await getStaffMembers();
      const filteredStaff = (response.staff || []).filter(s => s.role === 'staff');

      setStaffMembers(filteredStaff);
    } catch (err) {
      console.error("Failed to load staff members:", err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Handle deep linking to specific order from notifications
  useEffect(() => {
    const checkDeepLink = () => {
      if (orders.length > 0) {
        const hash = window.location.hash;
        if (hash.includes('?id=')) {
          const orderId = hash.split('?id=')[1]?.split('&')[0];
          if (orderId) {
            const order = orders.find(o => o.orderId === orderId);
            if (order) {
              setSelectedOrder(order);
              setShowOrderDetails(true);
              // Clean up the hash while staying on the same admin page
              window.location.hash = hash.split('?')[0];
            }
          }
        }
      }
    };

    checkDeepLink();
    window.addEventListener('hashchange', checkDeepLink);
    return () => window.removeEventListener('hashchange', checkDeepLink);
  }, [orders]);

  useEffect(() => {
    fetchStaffMembers();
  }, [isStaff]);

  const getStatusBadge = (status) => {
    const s = status?.toLowerCase() || "pending";
    const colors = {
      pending: "bg-yellow-100 text-yellow-700 border border-yellow-300",
      confirmed: "bg-blue-100 text-blue-700 border border-blue-300",
      processing: "bg-purple-100 text-purple-700 border border-purple-300",
      shipped: "bg-primary-100 text-primary-700 border border-indigo-300",
      out_for_delivery: "bg-blue-100 text-blue-700 border border-blue-400 font-bold",
      delivered: "bg-green-100 text-green-700 border border-green-300",
      cancelled: "bg-red-100 text-red-700 border border-red-300",
      returned: "bg-gray-100 text-gray-700 border border-gray-300",

      return_requested: "bg-orange-100 text-orange-700 border border-orange-300 animate-pulse",
      return_approved: "bg-blue-100 text-blue-700 border border-blue-300",
      return_rejected: "bg-red-50 text-red-600 border border-red-200",
      return_eligible: "bg-blue-50 text-blue-600 border border-blue-200",
    };

    // Format status text
    const formatText = (text) => text.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

    return (
      <span className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs rounded-full font-semibold whitespace-nowrap ${colors[s]}`}>
        {formatText(s)}
      </span>
    );
  };

  const getTotal = (order) => order?.orderSummary?.total || 0;
  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString("en-IN") : "N/A";

  // Export to CSV
  const exportToCSV = async () => {
    try {
      setIsExporting(true);

      if (filteredOrders.length === 0) {
        toastError("No orders to export");
        setIsExporting(false);
        return;
      }

      // Refine data for export (flattening complex fields as needed for specific format requirements)
      const dataToExport = filteredOrders.map(order => {
        const address = order.shippingAddress
          ? `${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}`
          : 'N/A';

        return {
          ...order,
          customerName: order.billingAddress?.fullName || order.shippingAddress?.fullName || order.userName || 'N/A',
          customerEmail: order.billingAddress?.email || order.shippingAddress?.email || order.email || 'N/A',
          customerPhone: order.billingAddress?.phone || order.shippingAddress?.phone || 'N/A',
          formattedAddress: address.replace(/,/g, ' '),
          formattedDate: formatDate(order.createdAt),
          orderTotal: order.orderSummary?.total || 0,
          assignedStaff: order.assignedTo?.staffName || 'Unassigned'
        };
      });

      const orderColumns = {
        'orderId': 'Order ID',
        'formattedDate': 'Date',
        'status': 'Status',
        'customerName': 'Customer Name',
        'customerEmail': 'Email',
        'customerPhone': 'Phone',
        'orderTotal': 'Total',
        'paymentMethod': 'Payment Method',
        'formattedAddress': 'Shipping Address',
        'assignedStaff': 'Assigned Staff'
      };

      const filename = `orders_export_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(dataToExport, filename, orderColumns);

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
        action: 'files_downloaded', // Using existing action or 'data_exported'
        category: 'orders',
        targetType: 'export',
        targetName: 'Orders Export',
        ipAddress: ipAddress,
        details: {
          file: filename,
          count: filteredOrders.length,
          filters: {
            status: filterStatus,
            search: searchTerm
          }
        }
      });

      success("Orders exported successfully");
    } catch (err) {
      console.error('Export failed:', err);
      toastError(`Failed to export orders: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const filteredOrders = useMemo(() => {
    let list = [...orders];

    if (filterStatus !== "All") {
      list = list.filter(
        (o) => o.status?.toLowerCase() === filterStatus.toLowerCase()
      );
    }

    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      list = list.filter(
        (o) =>
          o.orderId?.toLowerCase().includes(s) ||
          o.userName?.toLowerCase().includes(s) ||
          o.email?.toLowerCase().includes(s)
      );
    }

    return list;
  }, [orders, filterStatus, searchTerm]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus]);

  // Initial Trigger - Opens the confirmation modal OR executes directly
  const updateStatus = (order, newStatus, additionalData = null, skipConfirmation = false) => {
    if (skipConfirmation) {
      executeStatusUpdate(order, newStatus, additionalData);
    } else {
      setPendingStatusUpdate({ order, newStatus, additionalData });
      setShowStatusModal(true);
    }
  };

  // Wrapper for the modal confirmation
  const handleConfirmStatusUpdate = () => {
    if (!pendingStatusUpdate) return;
    executeStatusUpdate(
      pendingStatusUpdate.order,
      pendingStatusUpdate.newStatus,
      pendingStatusUpdate.additionalData
    );
  };

  // Actual Execution Function
  const executeStatusUpdate = async (order, newStatus, additionalData) => {
    setIsUpdatingStatus(true);

    try {
      const payload = {
        status: newStatus.toLowerCase(),
      };

      // Add refund details if present
      if (newStatus === 'refunded' && additionalData) {
        payload.refundDetails = additionalData;
      }

      await updateOrderStatus(order.userId, order.orderId, payload);

      // Update the orders list with new status and details
      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderId === order.orderId) {
            const updatedOrder = { ...o, status: newStatus };
            if (additionalData) {
              updatedOrder.refundDetails = additionalData;
            }
            return updatedOrder;
          }
          return o;
        })
      );

      // Also update selectedOrder if it's the one being modified
      if (selectedOrder && selectedOrder.orderId === order.orderId) {
        const updatedSelected = { ...selectedOrder, status: newStatus };
        if (additionalData) {
          updatedSelected.refundDetails = additionalData;
        }
        setSelectedOrder(updatedSelected);
      }

      let successMessage = `Order status updated to ${newStatus}`;
      if (newStatus === 'processing' || newStatus === 'processed') {
        successMessage = " Order is now being processed!";
      } else if (newStatus === 'shipped') {
        successMessage = " Order has been shipped successfully!";
      } else if (newStatus === 'out_for_delivery') {
        successMessage = " Order is now out for delivery!";
      } else if (newStatus === 'delivered') {
        successMessage = " Order marked as delivered successfully!";
      } else if (newStatus === 'confirmed') {
        successMessage = " Order has been confirmed successfully!";
      } else if (newStatus === 'returned') {
        successMessage = " Return confirmed! Inventory has been restored successfully.";
      } else if (newStatus === 'return_rejected') {
        successMessage = " Return request has been rejected.";
      } else if (newStatus === 'refunded') {
        successMessage = " Order marked as refunded successfully!";
      } else if (newStatus === 'return_approved') {
        successMessage = " Return request approved! Order is ready for pickup/verification.";
      }

      success(successMessage);

      // Close the modal after successful update
      setShowStatusModal(false);
      setPendingStatusUpdate(null);

      // Wait a moment before closing details so user sees the change
      if (['returned', 'return_rejected', 'refunded'].includes(newStatus)) {
        // Keep details open or handle specifically
      } else {
        setShowOrderDetails(false);
        setSelectedOrder(null);
      }

      // Refresh orders to get latest data
      await fetchOrders();
    } catch (err) {
      toastError(err.message || "Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleProcessReplacement = async (order) => {
    try {
      const response = await processReplacementOrder(order.userId, order.orderId);
      if (response.success) {
        success(`Replacement Order #${response.replacementOrder.orderId} created successfully`);
        await fetchOrders();
        setShowOrderDetails(false);
        setSelectedOrder(null);
      } else {
        toastError(response.message || "Failed to process replacement");
      }
    } catch (err) {
      toastError(err.message || "Failed to process replacement");
    }
  };

  const handleAssignOrder = async (staffId) => {
    if (!selectedOrder || !staffId) return;

    setIsAssigning(true);
    try {
      await assignOrderToStaff(selectedOrder.userId, selectedOrder.orderId, staffId);
      await fetchOrders();

      setShowAssignmentModal(false);
      setSelectedOrder(null);
      success("Order assigned to staff successfully!");
    } catch (err) {
      toastError(`Failed to assign order: ${err.message || 'Unknown error'}`);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleUnassignOrder = async () => {
    if (!selectedOrder) return;

    setIsAssigning(true);
    try {
      // API call to unassign the order
      await unassignOrder(selectedOrder.userId, selectedOrder.orderId);

      // Re-fetch orders to update the list
      await fetchOrders();

      // Close the modal
      setShowAssignmentModal(false);
      setSelectedOrder(null);
      success("Order unassigned successfully!");
    } catch (err) {
      toastError(`Failed to unassign order: ${err.message || 'Unknown error'}`);
    } finally {
      setIsAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading orders...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 sm:p-6 max-w-md w-full mx-4">
          <AlertCircle className="w-10 h-10 sm:w-12 sm:h-12 text-red-500 mb-3 sm:mb-4 mx-auto" />
          <h3 className="text-lg sm:text-xl font-bold text-red-800 mb-2 text-center">Error Loading Orders</h3>
          <p className="text-sm sm:text-base text-red-600 text-center mb-4">{error}</p>
          <button
            onClick={fetchOrders}
            className="w-full px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center gap-2 active:scale-95 transition-transform font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-primary-600 text-slate-900 font-sans overflow-x-hidden">
      <div className="p-3 xs:p-4 sm:p-5 lg:p-4 xl:p-8 max-w-[1600px] mx-auto">

        {/* Header */}
        <div className="mb-8 animate-fade-in-down">
          {/* Wrapper */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">

            {/* LEFT SIDE — Title + Mobile Refresh */}
            <div className="flex items-center justify-between w-full sm:w-auto">
              {!isStaff ? (
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-3 tracking-tight">
                  <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                    <PackageSearch className="w-8 h-8 text-primary-600" />
                  </div>
                  <span className="hidden sm:inline">Manage Orders</span>
                  <span className="sm:hidden">Orders</span>
                </h1>
              ) : (
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-3 tracking-tight">
                  <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                    <PackageSearch className="w-8 h-8 text-primary-600" />
                  </div>
                  <span className="hidden sm:inline">My Assigned Orders</span>
                  <span className="sm:hidden">My Orders</span>
                </h1>
              )}

              <div className="flex items-center gap-3 sm:hidden">
                <span className="bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 shadow-sm">
                  {orders.length}
                </span>
                {/* MOBILE Refresh only */}
                <button
                  onClick={fetchOrders}
                  className="flex items-center justify-center px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
                >
                  <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                </button>

                {/* MOBILE Export */}
                <button
                  onClick={exportToCSV}
                  disabled={isExporting || orders.length === 0}
                  className="flex items-center justify-center px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all disabled:opacity-50"
                >
                  <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                </button>
              </div>
            </div>

            {/* RIGHT SIDE — Desktop Refresh */}
            <div className="hidden sm:flex">
              <button
                onClick={fetchOrders}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 group"
              >
                <RefreshCw size={16} className={`group-hover:rotate-180 transition-transform duration-500 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh Data</span>
              </button>

              <button
                onClick={exportToCSV}
                disabled={isExporting || orders.length === 0}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-800 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                <Download size={16} className={isExporting ? "animate-bounce" : ""} />
                <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
            </div>
          </div>

          {/* Subtitle */}
          <p className="text-slate-500 text-base max-w-2xl ml-1 hidden sm:block">
            Track, manage, and process all customer orders efficiently.
          </p>
        </div>

        {/* Staff Info Banner */}
        {isStaff && (
          <div className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 flex items-start gap-4 shadow-sm animate-fade-in-up">
            <div className="p-2 bg-blue-100 rounded-xl">
              <AlertCircle className="w-6 h-6 text-blue-600" />
            </div>

            <div className="flex-1">
              <p className="text-blue-900 font-bold text-base">
                Assigned Orders Only
              </p>
              <p className="text-blue-700 text-sm mt-1 leading-relaxed">
                You are viewing only the orders assigned to you for processing. Update their status as you complete each stage of fulfillment.
              </p>
            </div>
          </div>
        )}

        {/* Filters Section */}
        <div className="bg-white shadow-xl shadow-slate-200/40 rounded-2xl p-5 mb-8 border border-slate-100 animate-fade-in-up delay-75">
          <div className="flex flex-col sm:flex-row gap-4 items-center">

            {/* Search */}
            <div className="relative flex-1 w-full group">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors" />
              <input
                type="text"
                placeholder="Search by Order ID, Name, Email or Phone..."
                className="w-full pl-12 pr-4 py-3.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-slate-600 placeholder:text-slate-400 text-primary-600 focus:bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Status Filter */}
            <div className="relative w-full sm:w-64">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <Filter className="w-4 h-4 text-slate-400" />
              </div>
              <select
                className="w-full pl-10 pr-10 py-3.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 appearance-none text-primary-600 focus:bg-white cursor-pointer font-bold text-slate-600 transition-all hover:border-slate-300"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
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
              <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Status Confirmation Modal */}
        {showStatusModal && pendingStatusUpdate && (
          <StatusUpdateConfirmationModal
            order={pendingStatusUpdate.order}
            newStatus={pendingStatusUpdate.newStatus}
            isProcessing={isUpdatingStatus}
            onClose={() => {
              setShowStatusModal(false);
              setPendingStatusUpdate(null);
            }}
            onConfirm={handleConfirmStatusUpdate}
          />
        )}

        {/* Top Pagination */}
        <div className="mb-6 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            className="bg-white/50 backdrop-blur-sm rounded-xl shadow-sm p-2 border border-slate-100"
          />
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 overflow-hidden animate-fade-in-up delay-100">
          <div className="overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
            <table className="w-full text-sm text-center">
              <thead className="bg-primary-900 text-white uppercase text-xs font-bold tracking-wider">
                <tr>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 rounded-tl-2xl text-left">Order ID</th>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 text-left">Customer</th>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 text-center">Payment</th>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 text-center">Total</th>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 text-left whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 xl:px-6 xl:py-4 text-center">Status</th>
                  {!isStaff && <th className="px-4 py-3 xl:px-6 xl:py-4 rounded-tr-2xl text-center">Assigned To</th>}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="hover:text-primary-600 transition-colors group animate-fade-in-up"
                    style={{ animationDelay: `${paginatedOrders.indexOf(order) * 50}ms` }}
                  >
                    <td className="px-4 py-3 xl:px-6 xl:py-4 text-left">
                      <div
                        className="font-mono font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-md mb-1 inline-block cursor-pointer hover:bg-primary-100 hover:scale-105 transition-all w-fit"
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowOrderDetails(true);
                        }}
                      >
                        #{order.orderId}
                      </div>

                      {(order.orderType === 'bulk' || order.orderType === 'business_bulk' || order.shippingAddress?.companyName) && (
                        <div className="mt-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200 uppercase tracking-wide inline-flex items-center gap-1">
                            <Building2 size={10} /> Bulk
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 xl:px-6 xl:py-4 text-left">
                      <div className="flex flex-col max-w-[120px] xl:max-w-[200px]">
                        <span className="font-bold text-slate-800 text-base truncate" title={order.userName}>{order.userName}</span>
                        <span className="text-xs text-slate-500 font-medium mt-0.5 truncate" title={order.email}>{order.email}</span>
                        {(order.shippingAddress?.phone || order.billingAddress?.phone) && (
                          <span className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                            <Phone size={12} />
                            <span className="truncate">{order.shippingAddress?.phone || order.billingAddress?.phone}</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 xl:px-6 xl:py-4">
                      <div className="flex flex-col items-center gap-1.5 justify-center">
                        <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${order.paymentMethod === 'cod' ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {order.paymentMethod === 'cod' ? <Banknote size={14} /> : <CreditCard size={14} />}
                          {order.paymentMethod === 'cod' ? 'COD' : 'Online'}
                        </span>

                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${order.paymentMethod === 'cod' && order.status !== 'delivered'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                          {order.paymentMethod === 'cod' && order.status !== 'delivered' ? 'Pending' : 'Verified'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 xl:px-6 xl:py-4 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <span className="font-bold text-slate-900 text-base">
                          ₹{getTotal(order).toLocaleString("en-IN")}
                        </span>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                          {order.items?.length || 0} items
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 xl:px-6 xl:py-4 whitespace-nowrap">
                      <div className="flex flex-col text-left">
                        <span className="font-bold text-slate-700 text-sm">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: '2-digit', month: 'short', year: 'numeric'
                          })}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </td>
                    <td
                      className="px-4 py-3 xl:px-6 xl:py-4 text-center cursor-pointer group-hover:scale-105 transition-transform"
                      onClick={() => {
                        // Smart status update logic based on current status
                        if (order.status === "pending") updateStatus(order, "processing");
                        else if (order.status === "processing") updateStatus(order, "shipped");
                        else if (order.status === "shipped") updateStatus(order, "out_for_delivery");
                        else if (order.status === "out_for_delivery") updateStatus(order, "delivered");
                        else {
                          // For other statuses, view details
                          setSelectedOrder(order);
                          setShowOrderDetails(true);
                        }
                      }}
                      title="Click to update status"
                    >
                      <div className="inline-block shadow-sm">
                        {getStatusBadge(order.status)}
                      </div>
                    </td>
                    {!isStaff && (
                      <td
                        className="px-4 py-3 xl:px-6 xl:py-4 text-center"
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOrder(order);
                            setShowAssignmentModal(true);
                          }}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border mx-auto ${order.assignedTo?.staffName
                            ? 'bg-white border-slate-200 text-slate-700 hover:text-primary-600'
                            : 'text-primary-600 border-dashed border-slate-300 text-slate-400 hover:text-primary-600 hover:border-primary-300 hover:bg-primary-50'
                            }`}
                        >
                          {order.assignedTo?.staffName ? (
                            <>
                              <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold">
                                {order.assignedTo.staffName.charAt(0)}
                              </div>
                              <span className="truncate max-w-[80px]">{order.assignedTo.staffName}</span>
                            </>
                          ) : (
                            <>
                              <UserPlus size={14} /> Assign
                            </>
                          )}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}

                {filteredOrders.length === 0 && (
                  <tr>
                    <td className="text-center py-16 text-slate-400" colSpan="7">
                      <div className="text-primary-600 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                        <PackageSearch className="w-10 h-10 text-slate-300" />
                      </div>
                      <p className="text-lg font-bold text-slate-500">No orders found.</p>
                      <p className="text-sm">Try adjusting your search or filters.</p>
                      <button onClick={() => { setFilterStatus('All'); setSearchTerm(''); }} className="mt-4 text-primary-600 font-bold hover:underline">
                        Clear filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-5">
          {paginatedOrders.map((order) => (
            <div
              key={order.orderId}
              onClick={() => {
                setSelectedOrder(order);
                setShowOrderDetails(true);
              }}
              className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden animate-fade-in-up cursor-pointer active:scale-[0.98] transition-all"
            >
              {/* Card Header */}
              <div className="bg-primary-900 p-5 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                <div className="flex justify-between items-start mb-3 relative z-10">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Order ID</span>
                      {(order.orderType === 'bulk' || order.shippingAddress?.companyName) && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20 text-white border border-white/10 uppercase tracking-wide">
                          Bulk
                        </span>
                      )}
                    </div>
                    <p className="font-mono font-bold text-lg text-white">#{order.orderId}</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-lg p-1">
                    {getStatusBadge(order.status)}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-slate-300 relative z-10">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                  <div className="w-1 h-1 text-primary-6000 rounded-full"></div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-5">

                {/* Customer Info */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full text-primary-600 flex items-center justify-center border border-slate-100 shrink-0">
                    <User className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Customer</p>
                    <p className="font-bold text-slate-800 text-base truncate">{order.userName}</p>
                    <p className="text-sm text-slate-500 truncate">{order.email}</p>
                    {(order.shippingAddress?.phone || order.billingAddress?.phone) && (
                      <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-sm">
                        <Phone size={12} />
                        <span>{order.shippingAddress?.phone || order.billingAddress?.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="h-px text-primary-600"></div>

                {/* Payment Info */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full text-primary-600 flex items-center justify-center border border-slate-100 shrink-0">
                    {order.paymentMethod === 'cod' ? <Banknote className="w-5 h-5 text-amber-500" /> : <CreditCard className="w-5 h-5 text-emerald-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Payment</p>
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="font-bold text-slate-700 text-sm">
                        {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border uppercase ${order.paymentMethod === 'cod' && order.status !== 'delivered'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                        {order.paymentMethod === 'cod' && order.status !== 'delivered' ? 'Pending' : 'Paid'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Summary Box */}
                <div className="text-primary-600 rounded-xl p-4 border border-slate-100 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Items</p>
                    <p className="font-bold text-slate-800 text-lg">
                      {order.items?.length || 0} <span className="text-sm font-medium text-slate-400">products</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Amount</p>
                    <p className="font-bold text-primary-600 text-lg">
                      ₹{getTotal(order).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-col gap-3">
                  {/* Primary Action Button based on status */}
                  <div className="flex gap-3">


                    {/* Action Button */}
                    {(order.status === "pending" || order.status === "confirmed") && (
                      <button
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all font-bold text-sm shadow-lg shadow-purple-500/30 active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStatus(order, "processing");
                        }}
                      >
                        <Package size={18} />
                        Process
                      </button>
                    )}

                    {order.status === "processing" && (
                      <button
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary-900 text-white rounded-xl hover:bg-primary-800 transition-all font-bold text-sm shadow-lg shadow-primary-500/30 active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStatus(order, "shipped");
                        }}
                      >
                        <Truck size={18} />
                        Ship Order
                      </button>
                    )}

                    {order.status === "shipped" && (
                      <button
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold text-sm shadow-lg shadow-blue-500/30 active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStatus(order, "out_for_delivery");
                        }}
                      >
                        <Truck size={18} />
                        Out for Delivery
                      </button>
                    )}

                    {order.status === "out_for_delivery" && (
                      <button
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-bold text-sm shadow-lg shadow-emerald-500/30 active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStatus(order, "delivered");
                        }}
                      >
                        <CheckCircle size={18} />
                        Complete Delivery
                      </button>
                    )}
                  </div>

                  {/* Assignment Button - Only for pending orders */}
                  {!isStaff && order.status === "pending" && (
                    <button
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 text-slate-600 border border-slate-200 rounded-xl hover:bg-white hover:border-purple-200 hover:text-purple-700 transition-all font-bold text-sm"
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowAssignmentModal(true);
                      }}
                    >
                      {order.assignedTo?.staffName ? (
                        <>
                          <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-xs font-bold text-purple-700">
                            {order.assignedTo.staffName.charAt(0)}
                          </div>
                          <span>Reassign ({order.assignedTo.staffName})</span>
                        </>
                      ) : (
                        <>
                          <UserPlus size={18} />
                          <span>Assign Staff Member</span>
                        </>
                      )}
                    </button>
                  )}
                </div>


              </div>
            </div>
          ))}

          {paginatedOrders.length === 0 && (
            <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-10 text-center animate-fade-in-up">
              <div className="text-primary-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <PackageSearch className="w-10 h-10 text-slate-300" />
              </div>
              <p className="text-slate-500 font-bold mb-1">No orders found</p>
              <p className="text-sm text-slate-400">Try adjusting your filters</p>
            </div>
          )}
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

        {/* Footer Stats */}
        <div className="bg-primary-900 rounded-2xl shadow-xl shadow-slate-900/20 p-5 border border-slate-800 text-slate-400 text-sm hidden sm:block">
          <div className="flex items-center justify-between">
            <div>
              Showing <span className="font-bold text-white">{startIndex + 1}</span> to{" "}
              <span className="font-bold text-white">{Math.min(endIndex, filteredOrders.length)}</span> of{" "}
              <span className="font-bold text-white">{filteredOrders.length}</span> orders
              {filterStatus !== "All" && (
                <span className="ml-2 opacity-75">
                  (filtered from <span className="font-semibold text-slate-300">{orders.length}</span> total)
                </span>
              )}
            </div>
            {filterStatus !== "All" && (
              <button
                onClick={() => setFilterStatus("All")}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-bold transition-all text-xs uppercase tracking-wider"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {showOrderDetails && selectedOrder && (
          <OrderDetailsModal
            order={selectedOrder}
            onClose={() => {
              setShowOrderDetails(false);
              setSelectedOrder(null);
            }}
            updateStatus={updateStatus}
            processReplacement={handleProcessReplacement}
            currentUser={currentUser}
            API_BASE_URL={API_BASE_URL}
            setShowAssignmentModal={setShowAssignmentModal}
            setSelectedOrder={setSelectedOrder}
            setShowOrderDetails={setShowOrderDetails}
          />
        )}

        {!isStaff && showAssignmentModal && selectedOrder && (
          <AssignmentModal
            order={selectedOrder}
            staffMembers={staffMembers}
            onClose={() => {
              setShowAssignmentModal(false);
              setSelectedOrder(null);
            }}
            onAssign={handleAssignOrder}
            onUnassign={handleUnassignOrder}
            isAssigning={isAssigning}
          />
        )}

      </div>
    </div >
  );
};

export default AdminOrders;
