import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Shield,
  Truck,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  X,
  Package,
  CheckCircle,
  XCircle,
  RotateCcw,
  FileText,
  Loader2,
  AlertCircle,
  Building2,
  Box,
  Map as MapIcon
} from 'lucide-react';
import { trackOrderPublic } from '../api/tracking';

const iconMap = {
  'ShoppingBag': ShoppingBag,
  'Shield': Shield,
  'Package': Package,
  'Truck': Truck,
  'CheckCircle': CheckCircle,
  'XCircle': XCircle,
  'RotateCcw': RotateCcw,
  'FileText': FileText
};

const colorMap = {
  'bg-yellow-500': 'bg-amber-500',
  'bg-blue-500': 'bg-blue-600',
  'bg-purple-500': 'bg-indigo-600',
  'bg-orange-500': 'bg-orange-500',
  'bg-green-500': 'bg-emerald-500',
  'bg-red-500': 'bg-red-500',
  'bg-gray-500': 'bg-slate-500'
};

function TrackOrder() {
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [trackingResult, setTrackingResult] = useState(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const handleTrack = async () => {
    if (!identifier || !email) {
      setError('Please enter both Order/Tracking ID and Email');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    setTrackingResult(null);

    try {
      const response = await trackOrderPublic(identifier.trim(), email.trim());
      if (response.success) {
        setTrackingResult(response);
      } else {
        setError(response.message || 'Order not found');
      }
    } catch (err) {
      setError(err.message || 'Failed to track order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setIdentifier('');
    setEmail('');
    setTrackingResult(null);
    setError('');
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Processing' },
      confirmed: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Confirmed' },
      processing: { bg: 'bg-indigo-100', text: 'text-indigo-800', label: 'In Production' },
      shipped: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Dispatched' },
      delivered: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'Delivered' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelled' },
      returned: { bg: 'bg-slate-100', text: 'text-slate-800', label: 'Returned' },
    };
    return badges[status] || badges.pending;
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white pt-12 pb-20 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <motion.div
              className="flex-1"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-sm font-medium mb-4">
                <MapIcon size={14} /> Logistics Tracker
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
                Track Your <span className="text-blue-400">Consignment</span>
              </h1>
              <p className="text-slate-300 text-lg max-w-xl">
                Real-time visibility for your electrical equipment deliveries. Track shipment status, estimated arrival, and proof of delivery.
              </p>
            </motion.div>

            <motion.div
              className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl max-w-sm w-full"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Tracking / Order ID</label>
                  <input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    placeholder="e.g., TRK-8821"
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    placeholder="authorized@email.com"
                    disabled={loading}
                  />
                </div>

                {error && (
                  <motion.div
                    className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg flex items-start gap-2"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                  >
                    <AlertCircle size={16} className="text-red-400 mt-0.5" />
                    <span className="text-xs text-red-200">{error}</span>
                  </motion.div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={handleTrack}
                    disabled={loading}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-900/50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
                    {loading ? 'Locating...' : 'Track Now'}
                  </button>
                  {trackingResult && (
                    <button onClick={handleReset} className="px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors">
                      <RotateCcw size={20} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Results Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 pb-16">

        {trackingResult && trackingResult.order ? (
          <motion.div
            className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Order Header Badge */}
            <div className="bg-slate-50 border-b border-gray-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {trackingResult.orderType === 'bulk' ? 'Bulk Shipment' : 'Standard Order'}
                  </h2>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusBadge(trackingResult.order.status).bg} ${getStatusBadge(trackingResult.order.status).text}`}>
                    {getStatusBadge(trackingResult.order.status).label}
                  </span>
                </div>
                <p className="text-gray-500 text-sm">ID: <span className="font-mono text-gray-700">{trackingResult.orderType === 'bulk' ? trackingResult.order.bulkOrderId : trackingResult.order.orderId}</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-semibold">Estimated Arrival</p>
                <p className="text-xl font-bold text-blue-600">
                  {formatDate(trackingResult.order.estimatedDelivery || trackingResult.order.expectedDelivery)}
                </p>
              </div>
            </div>

            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left: Timeline */}
              <div className="lg:col-span-2 space-y-8">
                <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2 mb-4">Shipment Progress</h3>
                <div className="relative pl-4 border-l-2 border-gray-100 space-y-8">
                  {trackingResult.order.timeline && trackingResult.order.timeline.map((item, index) => {
                    const IconComponent = iconMap[item.icon] || Package;
                    const colorClass = colorMap[item.color] || 'bg-slate-200';
                    const isCompleted = item.completed;

                    return (
                      <motion.div
                        key={index}
                        className="relative pl-6"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <div className={`absolute -left-[21px] top-0 w-10 h-10 ${isCompleted ? colorClass : 'bg-gray-100'} rounded-full border-4 border-white shadow-sm flex items-center justify-center z-10`}>
                          <IconComponent size={18} className={isCompleted ? 'text-white' : 'text-gray-400'} />
                        </div>
                        <div className={`pt-1 ${isCompleted ? 'opacity-100' : 'opacity-40 grayscale'}`}>
                          <h4 className="font-bold text-gray-900">{item.status}</h4>
                          <p className="text-xs text-gray-500 mb-1">{item.date ? formatDateTime(item.date) : 'Pending'}</p>
                          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100 inline-block">
                            {item.description}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Details */}
              <div className="space-y-6">
                {/* Shipping Info Card */}
                <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <MapPin size={16} className="text-blue-500" /> Destination
                  </h4>
                  {trackingResult.orderType === 'regular' && trackingResult.order.shippingInfo ? (
                    <div className="text-sm text-gray-600 space-y-1">
                      <p className="font-semibold text-gray-900">{trackingResult.order.shippingInfo.fullName}</p>
                      <p>{trackingResult.order.shippingInfo.address}</p>
                      <p>{trackingResult.order.shippingInfo.city}, {trackingResult.order.shippingInfo.state} {trackingResult.order.shippingInfo.pincode}</p>
                      <p className="pt-2 text-xs text-gray-400">CONTACT: {trackingResult.order.shippingInfo.phone}</p>
                    </div>
                  ) : trackingResult.orderType === 'bulk' && trackingResult.order.companyInfo ? (
                    <div className="text-sm text-gray-600 space-y-1">
                      <p className="font-semibold text-gray-900">{trackingResult.order.companyInfo.companyName}</p>
                      <p>{trackingResult.order.companyInfo.address}</p>
                      <p>{trackingResult.order.companyInfo.city}, {trackingResult.order.companyInfo.zipCode}</p>
                      <p className="pt-2 text-xs text-gray-400">ATTN: {trackingResult.order.companyInfo.contactPerson}</p>
                    </div>
                  ) : null}
                </div>

                {/* Order Summary Card */}
                <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <Package size={16} className="text-blue-500" /> Contents
                  </h4>
                  <div className="space-y-3">
                    {trackingResult.order.items?.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex gap-3 items-center">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover bg-white border border-gray-100" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-white border border-gray-100 flex items-center justify-center"><Box size={16} className="text-gray-300" /></div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{item.productTitle || item.productName}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                    {trackingResult.order.items?.length > 3 && (
                      <p className="text-xs text-center text-blue-600 font-medium cursor-pointer hover:underline">
                        + {trackingResult.order.items.length - 3} more items
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setShowSupportModal(true)}
                  className="w-full py-3 bg-white border border-blue-200 text-blue-600 font-bold rounded-xl hover:bg-blue-50 transition shadow-sm"
                >
                  Report Issue
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Empty State */
          <motion.div
            className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Truck size={40} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Ready to Track</h3>
            <p className="text-gray-500 max-w-sm mx-auto">
              Enter your credentials above to access industrial-grade shipment tracking for your order.
            </p>
          </motion.div>
        )}
      </div>

      {/* Support Modal (Simplified) */}
      <AnimatePresence>
        {showSupportModal && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 relative"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              <button onClick={() => setShowSupportModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2"><Phone size={20} className="text-blue-600" /> Logistic Support</h3>
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Direct Line</p>
                  <p className="text-lg font-bold text-blue-600">1800-456-7890</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Email</p>
                  <p className="text-base font-bold text-gray-800">logistics@electrostore.com</p>
                </div>
                <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700">Start Live Chat</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default TrackOrder;