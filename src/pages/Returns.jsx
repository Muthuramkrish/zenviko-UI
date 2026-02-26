import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Shield, ChevronRight, Package, ArrowLeft, CheckCircle, Clock, X, AlertCircle, Phone, Mail, MessageCircle, Box, AlertTriangle, FileCheck, Truck } from 'lucide-react';
import { useToast } from '../context/ToastContext';

// Memoized Return Form Modal
const ReturnFormModal = React.memo(({ show, onClose, formState, onInputChange, onSubmit, reasons }) => {
  if (!show) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>

          <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
            <div className="p-3 bg-indigo-50 rounded-xl">
              <RefreshCw size={24} className="text-indigo-600" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Start a Return</h3>
              <p className="text-gray-500 text-sm">Submit your request for damaged or incompatible items.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Order Number *</label>
                <input
                  type="text"
                  name="orderNumber"
                  value={formState.orderNumber}
                  onChange={onInputChange}
                  placeholder="e.g., ORD-12345"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  name="itemName"
                  value={formState.itemName}
                  onChange={onInputChange}
                  placeholder="e.g., Siemens Contactor"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Reason for Return *</label>
              <select
                name="reason"
                value={formState.reason}
                onChange={onInputChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none bg-white"
              >
                <option value="">Select a technical reason</option>
                {reasons.map((reason, idx) => (
                  <option key={idx} value={reason}>{reason}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Technical Details</label>
              <textarea
                name="description"
                value={formState.description}
                onChange={onInputChange}
                placeholder="Please describe the defect or compatibility issue..."
                rows="4"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
              />
            </div>

            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
              <AlertCircle className="text-blue-600 flex-shrink-0" size={20} />
              <p className="text-xs sm:text-sm text-blue-800">
                <strong>Important:</strong> Parts must be uninstalled and in original anti-static packaging. Return labels are generated within 24hrs of approval.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={onSubmit}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200"
              >
                Submit Request
              </button>
              <button
                onClick={onClose}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
});

// Memoized Contact Support Modal
const ContactSupportModal = React.memo(({ show, onClose }) => {
  if (!show) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>

          <h3 className="text-2xl font-bold text-center text-gray-900 mb-6">Return Support</h3>

          <div className="space-y-4">
            <div className="bg-gray-50 p-5 rounded-xl hover:shadow-md transition-all border border-gray-100">
              <div className="flex items-center mb-2">
                <Phone size={20} className="text-indigo-600 mr-2" />
                <h4 className="font-bold text-gray-900">Priority Line</h4>
              </div>
              <p className="text-sm text-gray-500 mb-1 ml-7">Mon–Sat: 9AM – 9PM</p>
              <p className="text-lg font-bold text-indigo-600 ml-7">1800-456-7890</p>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl hover:shadow-md transition-all border border-gray-100">
              <div className="flex items-center mb-2">
                <Mail size={20} className="text-indigo-600 mr-2" />
                <h4 className="font-bold text-gray-900">RMA Department</h4>
              </div>
              <p className="text-sm text-gray-500 mb-1 ml-7">Send photos for approval</p>
              <p className="text-sm font-bold text-indigo-600 ml-7">returns@electrostore.com</p>
            </div>

            <button className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 flex items-center justify-center gap-2">
              <MessageCircle size={20} />
              Start Live Chat
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
});

function Returns() {
  const { success, error } = useToast();
  const [selectedModal, setSelectedModal] = useState(null);
  const [returnForm, setReturnForm] = useState({
    orderNumber: '',
    itemName: '',
    reason: '',
    description: ''
  });

  const returnSteps = useMemo(() => ([
    { title: 'Initiate Request', desc: 'Select order & item from dashboard.' },
    { title: 'Tech Approval', desc: 'Our engineers verify the compatibility/defect claim.' },
    { title: 'Ship Back', desc: 'Use our prepaid label & industrial packaging.' },
    { title: 'Quality Check', desc: 'Inspection at our QC facility (2-3 days).' },
    { title: 'Refund/Replace', desc: 'Credit processed or replacement dispatched.' },
  ]), []);

  const nonReturnableItems = useMemo(() => ([
    'Cut-to-length cables & wires',
    'Installed switchgear (unless defective)',
    'Custom-built control panels',
    'Clearance aisle items',
    'Consumables (fuses, tapes, ties)'
  ]), []);

  const returnReasons = useMemo(() => ([
    'Defective / Dead on Arrival',
    'Incompatible Specifications',
    'Wrong Item Shipped',
    'Transit Damage',
    'Ordered Wrong Part Number',
    'Other'
  ]), []);

  const handleStartReturn = useCallback(() => setSelectedModal('return-form'), []);
  const handleContactSupport = useCallback(() => setSelectedModal('contact-support'), []);

  const handleCloseModal = useCallback(() => {
    setSelectedModal(null);
    setReturnForm({ orderNumber: '', itemName: '', reason: '', description: '' });
  }, []);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setReturnForm(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmitReturn = useCallback(() => {
    if (!returnForm.orderNumber || !returnForm.itemName || !returnForm.reason) {
      error('Please fill in all required fields');
      return;
    }
    success('RMA request generated! Reference ID sent to email.');
    handleCloseModal();
  }, [returnForm, handleCloseModal, error, success]);

  // Scroll to bulk policy
  useEffect(() => {
    if (sessionStorage.getItem('scroll_to_bulk_policy')) {
      const el = document.getElementById('bulk-policy');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-purple-300', 'transition-all', 'duration-1000');
        setTimeout(() => el.classList.remove('ring-4', 'ring-purple-300'), 2000);
      }
      sessionStorage.removeItem('scroll_to_bulk_policy');
    }
  }, []);

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white pt-12 pb-20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-sm font-medium mb-4">
                <RefreshCw size={14} /> RMA Center
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
                Returns & <br /> <span className="text-indigo-400">Replacements</span>
              </h1>
              <p className="text-slate-300 text-lg max-w-xl">
                Streamlined process for industrial returns. We understand downtime is costly, so we prioritize quick resolutions.
              </p>
            </motion.div>
            <motion.div
              className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl max-w-sm w-full"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <FileCheck className="text-indigo-400" /> Quick Action
              </h3>
              <p className="text-sm text-slate-300 mb-4">Have an issue with a recent order?</p>
              <button
                onClick={handleStartReturn}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-900/50"
              >
                Start Return Request
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 pb-16">

        {/* Policy Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <motion.div
            className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-gray-100 hover:border-green-200 transition-all"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-4">
              <Shield size={24} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">7-Day Standard Return</h3>
            <p className="text-gray-600 leading-relaxed">
              Unused, unopened items in original packaging can be returned within 7 days. Ideal for surplus project stock.
            </p>
          </motion.div>
          <motion.div
            className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-gray-100 hover:border-blue-200 transition-all"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Defect Protection</h3>
            <p className="text-gray-600 leading-relaxed">
              Dead-on-arrival or manufacturing defects are covered for immediate replacement with free expedited shipping.
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          {/* Return Process */}
          <motion.div
            className="lg:col-span-2"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Industrial RMA Process</h3>
            <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8">
              <div className="space-y-8">
                {returnSteps.map((step, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg font-bold flex items-center justify-center text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{step.title}</h4>
                      <p className="text-sm text-gray-600 pt-1">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Exceptions */}
          <motion.div
            className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle className="text-orange-500" /> Non-Returnable
            </h3>
            <ul className="space-y-3">
              {nonReturnableItems.map((item, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-gray-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1.5 flex-shrink-0"></div>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 p-4 bg-orange-50 rounded-xl text-xs text-orange-800 leading-relaxed">
              <strong>Note:</strong> Customized industrial panels and cut-cables cannot be restocked. Please verify specs before ordering.
            </div>
          </motion.div>
        </div>

        {/* Bulk Policy */}
        <motion.div
          id="bulk-policy"
          className="bg-gradient-to-br from-slate-900 to-indigo-900 rounded-2xl p-8 text-white mb-16 relative overflow-hidden"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
        >
          <div className="absolute top-0 right-0 p-10 opacity-10">
            <Package size={140} />
          </div>
          <div className="relative z-10">
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
              <Box /> Bulk & B2B Replacement Policy
            </h3>
            <p className="text-indigo-200 mb-8 max-w-2xl">
              For wholesale orders involving pallets or crates, we enforce strict QC protocols. Partial returns are accepted only for verified defective units.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
              <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10">
                <h4 className="font-bold text-white mb-2">Restocking Fee</h4>
                <p className="text-sm text-indigo-200">20% fee applies to non-defective bulk returns to cover handling and re-certification.</p>
              </div>
              <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10">
                <h4 className="font-bold text-white mb-2">48-Hour Reporting</h4>
                <p className="text-sm text-indigo-200">Damages must be reported within 48hrs of freight delivery with photographic evidence.</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Support Banner */}
        <motion.div
          className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 md:p-10 text-center"
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
        >
          <h2 className="text-2xl font-bold text-indigo-900 mb-4">Need RMA Assistance?</h2>
          <p className="text-indigo-700 mb-8 max-w-2xl mx-auto">
            Our technical support team can help troubleshoot potential issues before you initiate a return.
          </p>
          <button
            onClick={handleContactSupport}
            className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200"
          >
            Contact Support
          </button>
        </motion.div>

      </div>

      <ReturnFormModal
        show={selectedModal === 'return-form'}
        onClose={handleCloseModal}
        formState={returnForm}
        onInputChange={handleInputChange}
        onSubmit={handleSubmitReturn}
        reasons={returnReasons}
      />

      <ContactSupportModal
        show={selectedModal === 'contact-support'}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default Returns;