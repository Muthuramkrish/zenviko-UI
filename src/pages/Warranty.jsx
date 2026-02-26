import React, { useCallback, useMemo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, RefreshCw, HelpCircle, CheckCircle, AlertCircle, FileText, X, Zap, Umbrella, PenTool, ShieldCheck, Download, Calendar } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const Modal = ({ title, children, onClose }) => (
  <AnimatePresence>
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <motion.div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"><X size={24} /></button>
        <h3 className="text-xl font-bold text-gray-900 mb-6 pr-8">{title}</h3>
        {children}
      </motion.div>
    </div>
  </AnimatePresence>
);

const WarrantyClaimForm = React.memo(({ show, onClose, claimFormData, setClaimFormData, handleClaimSubmit }) => {
  if (!show) return null;
  const handleChange = useCallback((e) => { const { name, value } = e.target; setClaimFormData(prev => ({ ...prev, [name]: value })); }, [setClaimFormData]);

  return (
    <Modal title="File Warranty Clam" onClose={onClose}>
      <form onSubmit={handleClaimSubmit} className="space-y-4">
        <div className="p-3 bg-yellow-50 border border-yellow-100 rounded-lg flex gap-3 text-sm text-yellow-800 mb-4">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          Ensure you have the invoice and product serial number ready.
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Order Number</label>
            <input name="orderNumber" value={claimFormData.orderNumber} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600 transition-colors" placeholder="ORD-..." required />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Serial No.</label>
            <input name="productName" value={claimFormData.productName} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600 transition-colors" placeholder="SN..." required />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-500 uppercase">Issue Description</label>
          <textarea name="issue" value={claimFormData.issue} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" rows="3" placeholder="Describe the fault..." required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Email</label>
            <input type="email" name="email" value={claimFormData.email} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Phone</label>
            <input type="tel" name="phone" value={claimFormData.phone} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" required />
          </div>
        </div>
        <div className="pt-4 flex gap-3">
          <button type="submit" className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200">Submit Claim</button>
          <button type="button" onClick={onClose} className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition">Cancel</button>
        </div>
      </form>
    </Modal>
  );
});

const ProductRegistrationForm = React.memo(({ show, onClose, registerFormData, setRegisterFormData, handleRegisterSubmit }) => {
  if (!show) return null;
  const handleChange = useCallback((e) => { const { name, value } = e.target; setRegisterFormData(prev => ({ ...prev, [name]: value })); }, [setRegisterFormData]);

  return (
    <Modal title="Register Product" onClose={onClose}>
      <form onSubmit={handleRegisterSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-500 uppercase">Product Name</label>
          <input name="productName" value={registerFormData.productName} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" placeholder="e.g. Industrial Fan" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Serial Number</label>
            <input name="serialNumber" value={registerFormData.serialNumber} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase">Purchased Date</label>
            <input type="date" name="purchaseDate" value={registerFormData.purchaseDate} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" required />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-500 uppercase">Contact Email</label>
          <input type="email" name="email" value={registerFormData.email} onChange={handleChange} className="w-full border-b border-gray-300 py-2 text-sm focus:outline-none focus:border-blue-600" required />
        </div>
        <div className="pt-4 flex gap-3">
          <button type="submit" className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition shadow-lg shadow-green-200">Register</button>
        </div>
      </form>
    </Modal>
  );
});

function Warranty() {
  const { success } = useToast();
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [claimFormData, setClaimFormData] = useState({ orderNumber: '', productName: '', issue: '', email: '', phone: '' });
  const [registerFormData, setRegisterFormData] = useState({ productName: '', serialNumber: '', purchaseDate: '', email: '', phone: '' });

  const warrantyCategories = useMemo(() => ([
    { category: 'Switchgear', period: '1 Year', coverage: 'Mechanism failure', color: 'bg-purple-500' },
    { category: 'Cabling', period: '6 Months', coverage: 'Insulation defects', color: 'bg-orange-500' },
    { category: 'Motors/Fans', period: '2 Years', coverage: 'Coil burnout', color: 'bg-emerald-500' },
    { category: 'Lighting', period: '1 Year', coverage: 'Driver failure', color: 'bg-blue-500' },
  ]), []);

  const openClaimForm = useCallback(() => setShowClaimForm(true), []);
  const closeClaimForm = useCallback(() => setShowClaimForm(false), []);
  const openRegisterForm = useCallback(() => setShowRegisterForm(true), []);
  const closeRegisterForm = useCallback(() => setShowRegisterForm(false), []);

  const handleClaimSubmit = useCallback((e) => { e.preventDefault(); success('Claim submitted. Ticket #9921 created.'); setShowClaimForm(false); }, [success]);
  const handleRegisterSubmit = useCallback((e) => { e.preventDefault(); success('Asset registered successfully.'); setShowRegisterForm(false); }, [success]);

  useEffect(() => {
    document.body.style.overflow = (showClaimForm || showRegisterForm) ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [showClaimForm, showRegisterForm]);

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white pt-12 pb-24 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-3xl"></div>
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-sm font-medium mb-6">
              <ShieldCheck size={14} /> Asset Protection
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold mb-6">Warranty & Coverage</h1>
            <p className="text-slate-300 text-lg max-w-2xl mx-auto mb-10">
              Protect your electrical infrastructure. Register your products to activate extended coverage and priority support.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={openRegisterForm} className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2">
                <PenTool size={18} /> Register Product
              </button>
              <button onClick={openClaimForm} className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 backdrop-blur-sm transition-all flex items-center justify-center gap-2">
                <FileText size={18} /> File a Claim
              </button>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-20 pb-16">
        {/* Feature Grid */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ staggerChildren: 0.1 }}
        >
          {[
            { icon: Zap, title: 'Instant Replacement', desc: 'Dead-on-arrival items replaced within 24hrs.' },
            { icon: Umbrella, title: 'Total Coverage', desc: 'Parts & labor covered for manufacturing defects.' },
            { icon: Calendar, title: 'Up to 2 Years', desc: 'Extended warranty options available at checkout.' },
          ].map((f, i) => (
            <motion.div
              key={i}
              className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-gray-100"
              variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            >
              <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mb-4 text-slate-700"><f.icon size={24} /></div>
              <h3 className="font-bold text-gray-900 text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Coverage Categories */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Standard Warranty Periods</h2>
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.1 }}
          >
            {warrantyCategories.map((c, i) => (
              <motion.div
                key={i}
                className="bg-white p-5 rounded-xl border border-gray-200 hover:border-blue-200 transition-all group"
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
              >
                <div className={`w-full h-1.5 rounded-full ${c.color} mb-4 opacity-80 group-hover:opacity-100`}></div>
                <h4 className="font-bold text-gray-800 text-lg mb-1">{c.category}</h4>
                <p className="text-xl font-bold text-gray-900 mb-2">{c.period}</p>
                <p className="text-xs text-gray-500">{c.coverage}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Extension Plan */}
        <motion.div
          className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden flex flex-col md:flex-row items-center gap-10"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <div className="flex-1 space-y-6 relative z-10">
            <h3 className="text-3xl font-bold">Extended Protection Plans</h3>
            <p className="text-indigo-200 max-w-md">Need coverage beyond standard terms? Our industrial protection plans cover wear and tear for critical machinery.</p>
            <ul className="space-y-3">
              {['Dedicated Account Manager', 'On-site Repair Service', 'Annual Maintenance Check'].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-medium"><div className="p-1 bg-green-500/20 rounded-full"><CheckCircle size={14} className="text-green-400" /></div> {item}</li>
              ))}
            </ul>
            <button className="bg-white text-indigo-900 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition">View Plans</button>
          </div>
          <motion.div
            className="flex-1 w-full max-w-sm relative z-10"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
              <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
                <span className="font-bold">Platinum Care</span>
                <span className="text-2xl font-bold">₹499<span className="text-sm font-normal text-indigo-200">/yr</span></span>
              </div>
              <div className="space-y-2 mb-6">
                <div className="h-2 bg-white/20 rounded-full w-3/4"></div>
                <div className="h-2 bg-white/20 rounded-full w-1/2"></div>
              </div>
              <button className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition">Upgrade Now</button>
            </div>
          </motion.div>
        </motion.div>

        {/* Documents */}
        <motion.div
          className="mt-16 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-gray-500 text-sm mb-4">Need the fine print?</p>
          <button className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline">
            <Download size={16} /> Download Full Warranty Policy (PDF)
          </button>
        </motion.div>
      </div>

      <WarrantyClaimForm show={showClaimForm} onClose={closeClaimForm} claimFormData={claimFormData} setClaimFormData={setClaimFormData} handleClaimSubmit={handleClaimSubmit} />
      <ProductRegistrationForm show={showRegisterForm} onClose={closeRegisterForm} registerFormData={registerFormData} setRegisterFormData={setRegisterFormData} handleRegisterSubmit={handleRegisterSubmit} />
    </div>
  );
}

export default Warranty;