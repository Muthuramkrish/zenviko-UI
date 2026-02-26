import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Truck, Clock, MapPin, ChevronRight, Shield, Package, CheckCircle, X, Phone, Mail, MessageCircle, Zap, Box, HardHat } from 'lucide-react';
import { useToast } from '../context/ToastContext';

// Memoized Check Delivery Modal
const DeliveryCheckModal = React.memo(({ show, onClose, pincode, setPincode, deliveryEstimate, onPincodeCheck }) => {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>

            <div className="flex items-center justify-center w-16 h-16 bg-blue-50 rounded-full mx-auto mb-6">
              <MapPin size={32} className="text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-center text-gray-900 mb-2">Check Availability</h3>
            <p className="text-gray-500 text-center mb-6">
              Enter your delivery pincode to check estimated delivery timelines.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Area Pincode</label>
                <div className="relative">
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="e.g., 110001"
                    maxLength="6"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none"
                  />
                  {pincode.length === 6 && (
                    <CheckCircle className="absolute right-3 top-3.5 text-green-500 w-5 h-5" />
                  )}
                </div>
              </div>

              <AnimatePresence>
                {deliveryEstimate && (
                  <motion.div
                    className="bg-green-50 border border-green-200 rounded-xl p-4"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle size={16} /> Service Available
                    </h4>
                    <div className="space-y-2 text-sm text-green-800">
                      <div className="flex justify-between">
                        <span>Standard Shipping:</span>
                        <span className="font-semibold">{deliveryEstimate.standard}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Heavy Cargo:</span>
                        <span className="font-semibold">{deliveryEstimate.cargo || '7-10 days'}</span>
                      </div>
                      <div className="flex justify-between border-t border-green-200 pt-2 mt-2">
                        <span>Cash on Delivery:</span>
                        <span className="font-semibold">{deliveryEstimate.cod ? 'Available' : 'Prepaid Only'}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={onPincodeCheck}
                  className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition shadow-lg shadow-blue-200 active:scale-95"
                >
                  Check Now
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-200 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

// Memoized Contact Support Modal
const ShippingContactModal = React.memo(({ show, onClose }) => {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>

            <h3 className="text-2xl font-bold text-center text-gray-900 mb-6">Logistics Support</h3>

            <div className="space-y-4">
              <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 p-5 rounded-xl hover:shadow-md transition-shadow">
                <div className="flex items-center mb-2">
                  <div className="p-2 bg-indigo-100 rounded-lg mr-3">
                    <Phone size={20} className="text-indigo-600" />
                  </div>
                  <h4 className="font-bold text-gray-900">Priority Support Line</h4>
                </div>
                <p className="text-sm text-gray-500 mb-1 ml-11">Mon–Sat: 9AM – 9PM</p>
                <p className="text-lg font-bold text-indigo-600 ml-11">1800-456-7890</p>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 p-5 rounded-xl hover:shadow-md transition-shadow">
                <div className="flex items-center mb-2">
                  <div className="p-2 bg-indigo-100 rounded-lg mr-3">
                    <Mail size={20} className="text-indigo-600" />
                  </div>
                  <h4 className="font-bold text-gray-900">Logistics Email</h4>
                </div>
                <p className="text-sm text-gray-500 mb-1 ml-11">Corporate inquiries & bulk tracking</p>
                <p className="text-sm font-bold text-indigo-600 ml-11">logistics@electrostore.com</p>
              </div>

              <button className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 flex items-center justify-center gap-2">
                <MessageCircle size={20} />
                Start Live Chat
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

function ShippingInfo() {
  const { error } = useToast();
  const [selectedModal, setSelectedModal] = useState(null);
  const [pincode, setPincode] = useState('');
  const [deliveryEstimate, setDeliveryEstimate] = useState(null);

  // Electrical-Specific Shipping Options
  const shippingOptions = useMemo(() => ([
    {
      icon: Box,
      title: 'Standard Ground',
      time: '5–7 Business Days',
      cost: 'Free > ₹10,000',
      description: 'Ideal for small components: switches, sockets, and general hardware.',
      color: 'bg-blue-50 text-blue-600'
    },
    {
      icon: Zap,
      title: 'Express Priority',
      time: '2-4 Business Days',
      cost: 'Starting ₹199',
      description: 'Fast-track for urgent project deadlines and critical spares.',
      color: 'bg-yellow-50 text-yellow-600'
    },
    {
      icon: Truck,
      title: 'Heavy Cargo',
      time: '7-12 Days',
      cost: 'Weight-based',
      description: 'Specialized handling for motors, heavy cables, and industrial panels.',
      color: 'bg-gray-100 text-gray-700'
    }
  ]), []);

  const shippingProcess = useMemo(() => ([
    {
      icon: Package,
      title: 'Order Processing',
      description: 'Orders verified within 24hrs for stock and compatibility.'
    },
    {
      icon: Shield,
      title: 'Safety Inspection',
      description: 'Electrical testing & rigorous visual check before packing.'
    },
    {
      icon: HardHat,
      title: 'Industrial Packaging',
      description: 'Anti-static, shock-proof packaging for sensitive equipment.'
    },
    {
      icon: Truck,
      title: 'Secure Transit',
      description: 'Insured shipping with real-time GPS tracking.'
    }
  ]), []);

  // Handlers
  const handleContactSupport = useCallback(() => setSelectedModal('contact'), []);
  const handleCheckDelivery = useCallback(() => setSelectedModal('delivery-check'), []);
  const handleCloseModal = useCallback(() => {
    setSelectedModal(null);
    setPincode('');
    setDeliveryEstimate(null);
  }, []);

  const handlePincodeCheck = useCallback(() => {
    if (!pincode || pincode.length !== 6) {
      error('Please enter a valid 6-digit pincode');
      return;
    }

    const metroAreas = ['110001', '400001', '560001', '600001', '700001'];
    const isMetro = metroAreas.some(metro => pincode.startsWith(metro.substring(0, 3)));

    setDeliveryEstimate({
      available: true,
      standard: isMetro ? '3-5 days' : '5-7 days',
      cargo: isMetro ? '5-7 days' : '7-10 days',
      express: isMetro ? '1-2 days' : '3-4 days',
      sameDay: isMetro ? 'Available' : 'N/A',
      cod: true
    });
  }, [pincode, error]);

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white pt-12 pb-20 relative overflow-hidden">
        {/* Abstract shapes for industrial feel */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-3xl"></div>

        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <motion.div
              className="flex-1 text-center md:text-left"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-sm font-medium mb-4">
                <Truck size={14} /> Global Logistics Partner
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
                Industrial Grade <br />
                <span className="text-blue-400">Shipping Solutions</span>
              </h1>
              <p className="text-slate-300 text-lg max-w-xl mx-auto md:mx-0">
                Reliable, insured delivery for sensitive electronics and heavy industrial equipment. We ensure your voltage reaches you safely.
              </p>
            </motion.div>

            <motion.div
              className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl max-w-sm w-full"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <MapPin className="text-blue-400" /> Pincode Checker
              </h3>
              <p className="text-sm text-slate-300 mb-4">Verify servicability at your project site.</p>
              <button
                onClick={handleCheckDelivery}
                className="w-full bg-blue-600 hover:bg-blue-50 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-900/50"
              >
                Check Availability
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 pb-16">

        {/* Shipping Tier Cards */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ staggerChildren: 0.1 }}
        >
          {shippingOptions.map((option, index) => (
            <motion.div
              key={index}
              className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-gray-100 hover:border-blue-200 transition-all hover:-translate-y-1 duration-300"
              variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            >
              <div className={`w-14 h-14 ${option.color} rounded-xl flex items-center justify-center mb-4`}>
                <option.icon size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{option.title}</h3>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-2xl font-bold text-blue-600">{option.time.split(' ')[0]}</span>
                <span className="text-gray-500 font-medium">days</span>
              </div>
              <p className="text-sm font-medium text-gray-500 mb-4 border-b border-dashed pb-4">{option.cost}</p>
              <p className="text-sm text-gray-600 leading-relaxed">{option.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Process Section */}
        <div className="mb-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Engineered for Safety</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Our 4-step logistics protocol ensures delicate circuit boards and heavy transformers arrive in perfect condition.
            </p>
          </div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.1 }}
          >
            {shippingProcess.map((step, index) => (
              <motion.div
                key={index}
                className="bg-white p-6 rounded-xl border border-gray-100 text-center group hover:shadow-lg transition-all"
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
              >
                <div className="w-16 h-16 bg-slate-50 text-slate-600 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                  <step.icon size={28} />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">{step.title}</h4>
                <p className="text-sm text-gray-500">{step.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Policy Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          <motion.div
            className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Shield className="text-blue-600" /> Shipping Policy
            </h3>
            <ul className="space-y-4">
              {[
                "Orders processed within 24 hours of electrical verification.",
                "Free shipping on bulk orders above ₹10,000.",
                "Mandatory insurance for items valued over ₹50,000.",
                "Specialized crating for fragile lighting fixtures.",
                "COD available for verified business accounts."
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle size={12} className="text-green-600" />
                  </div>
                  <span className="text-gray-700 text-sm font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            className="bg-gradient-to-br from-indigo-900 to-slate-900 p-8 rounded-2xl text-white flex flex-col justify-center relative overflow-hidden"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Package size={120} />
            </div>
            <h3 className="text-2xl font-bold mb-4 z-10">Project Logistics?</h3>
            <p className="text-indigo-200 mb-8 z-10">
              Need to ship a full container of solar panels or industrial generators?
              Our B2B logistics team handles complex freight requirements.
            </p>
            <button
              onClick={handleContactSupport}
              className="bg-white text-slate-900 font-bold py-3 px-6 rounded-xl w-fit hover:bg-blue-50 transition z-10"
            >
              Contact Commercial Logistics
            </button>
          </motion.div>
        </div>

        {/* Support Banner */}
        <motion.div
          className="bg-blue-50 border border-blue-100 rounded-2xl p-6 md:p-10 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="text-2xl font-bold text-blue-900 mb-4">Still have questions about delivery?</h2>
          <p className="text-blue-700 mb-8 max-w-2xl mx-auto">
            Our specialized electrical support team can help track your consignment or arrange special handling.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={handleContactSupport}
              className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
            >
              Contact Support
            </button>
            <a
              href="/"
              className="bg-white text-blue-600 border border-blue-200 px-8 py-3 rounded-xl font-bold hover:bg-blue-50 transition"
            >
              Back to Store
            </a>
          </div>
        </motion.div>

      </div>

      <DeliveryCheckModal
        show={selectedModal === 'delivery-check'}
        onClose={handleCloseModal}
        pincode={pincode}
        setPincode={setPincode}
        deliveryEstimate={deliveryEstimate}
        onPincodeCheck={handlePincodeCheck}
      />

      <ShippingContactModal
        show={selectedModal === 'contact'}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default ShippingInfo;