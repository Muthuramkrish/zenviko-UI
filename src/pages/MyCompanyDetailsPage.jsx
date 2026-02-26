import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, MapPin, Phone, Mail, ArrowLeft, Briefcase, Building2 } from 'lucide-react';
import { getAddresses, saveAddress, deleteAddress } from '../api/user.js';
import { useToast } from '../context/ToastContext';
import { useModal } from '../context/ModalContext';
import CompanyDetailsForm from '../components/CompanyDetailsForm.jsx';

const MyCompanyDetailsPage = ({ onBack }) => {
    const { success, error: toastError } = useToast();
    const { confirm } = useModal();
    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingAddress, setEditingAddress] = useState(null);
    const formRef = useRef(null);

    const [formData, setFormData] = useState({
        companyName: '',
        companyGst: '',
        contactPerson: '', // We'll map this to/from 'fullName'
        email: '',
        phone: '',
        address: '',
        city: '',
        district: '',
        state: 'Tamil Nadu',
        pincode: '',
        isDefault: false
    });
    const [formErrors, setFormErrors] = useState({});

    useEffect(() => {
        loadAddresses();
    }, []);

    const loadAddresses = async () => {
        try {
            setLoading(true);
            const data = await getAddresses();
            // Filter for Company Addresses (Must have company details or be labeled company)
            const companyAddresses = (data.addresses || []).filter(addr =>
                (addr.companyName && addr.gstNumber) || addr.label === 'company'
            );
            setAddresses(companyAddresses);
        } catch (error) {
            toastError('Failed to load company details. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, type, checked } = e.target;
        let { value } = e.target;

        if (type === 'checkbox') {
            setFormData({ ...formData, [name]: checked });
        } else {
            if (name === 'phone') value = (value || '').replace(/\D/g, '').slice(0, 10);
            if (name === 'pincode') value = (value || '').replace(/\D/g, '').slice(0, 6);

            setFormData({ ...formData, [name]: value });
        }
        setFormErrors(prev => ({ ...prev, [name]: '' }));
    };

    const validateForm = () => {
        const errors = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
        const phoneRegex = /^\d{10}$/;
        const pinRegex = /^\d{6}$/;
        const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

        if (!formData.companyName.trim()) errors.companyName = 'Company Name is required';
        if (!formData.companyGst.trim()) errors.companyGst = 'GST Number is required';
        // if (formData.companyGst && !gstRegex.test(formData.companyGst)) errors.companyGst = 'Invalid GST format';

        if (!formData.contactPerson.trim()) errors.contactPerson = 'Contact Person is required';

        if (!formData.email.trim()) errors.email = 'Email is required';
        else if (!emailRegex.test(formData.email)) errors.email = 'Enter a valid email';

        if (!formData.phone.trim()) errors.phone = 'Phone number is required';
        else if (!phoneRegex.test(formData.phone)) errors.phone = 'Enter a valid 10-digit phone number';

        if (!formData.address.trim()) errors.address = 'Address is required';
        if (!formData.city.trim()) errors.city = 'City is required';
        if (!formData.district.trim()) errors.district = 'District is required';
        if (!formData.state.trim()) errors.state = 'State is required';
        if (!formData.pincode.trim()) errors.pincode = 'PIN Code is required';
        else if (!pinRegex.test(formData.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code';

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        try {
            const addressData = {
                label: 'company', // Auto-set label
                companyName: formData.companyName,
                gstNumber: formData.companyGst,
                fullName: formData.contactPerson, // Map contactPerson to fullName
                email: formData.email,
                phone: formData.phone,
                address: formData.address,
                city: formData.city,
                district: formData.district,
                state: formData.state,
                pincode: formData.pincode,
                // isDefault: formData.isDefault, // Optional: default shipping address?
                _id: editingAddress?._id
            };

            await saveAddress(addressData);
            await loadAddresses();
            setShowForm(false);
            setEditingAddress(null);
            resetForm();
            success('Company details saved successfully!');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            toastError(error.message || 'Failed to save company details.');
        }
    };

    const resetForm = () => {
        setFormData({
            companyName: '',
            companyGst: '',
            contactPerson: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            district: '',
            state: 'Tamil Nadu',
            pincode: '',
            isDefault: false
        });
        setFormErrors({});
    };

    const handleEdit = (address) => {
        setEditingAddress(address);
        setFormData({
            companyName: address.companyName || '',
            companyGst: address.gstNumber || '',
            contactPerson: address.fullName || '', // Map fullName back to contactPerson
            email: address.email || '',
            phone: address.phone || '',
            address: address.address || '',
            city: address.city || '',
            district: address.district || '',
            state: address.state || 'Tamil Nadu',
            pincode: address.pincode || '',
            isDefault: address.isDefault || false
        });
        setShowForm(true);
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
    };

    const handleDelete = async (addressId) => {
        if (await confirm({ title: 'Delete Company', message: 'Delete this company profile?', type: 'danger' })) {
            try {
                await deleteAddress(addressId);
                loadAddresses();
                success('Deleted successfully');
            } catch (err) {
                toastError(err.message);
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <motion.div
                className="sticky top-0 z-10 bg-white shadow-md border-b"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <button onClick={onBack} className="flex items-center text-gray-600 hover:text-gray-900 transition-colors">
                            <ArrowLeft className="w-5 h-5 mr-2" /> Back
                        </button>
                        <h1 className="text-xl font-bold text-gray-900 flex-1 text-center">My Company Details</h1>
                        <button
                            onClick={() => { setShowForm(true); setEditingAddress(null); resetForm(); setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100); }}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Add New
                        </button>
                    </div>
                </div>
            </motion.div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="bg-white rounded-xl shadow-xl p-6 mb-8 border border-gray-200"
                        ref={formRef}
                    >
                        <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-3 flex items-center">
                            <Building2 className="w-6 h-6 mr-2 text-indigo-600" />
                            {editingAddress ? 'Edit Company Details' : 'Add Company Details'}
                        </h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            handleSubmit(e);
                        }}>
                            <CompanyDetailsForm
                                formData={formData}
                                handleInputChange={handleInputChange}
                                formErrors={formErrors}
                            />
                            <div className="flex space-x-4 pt-6 mt-2 border-t">
                                <button type="submit" className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-bold shadow-md">
                                    Save Details
                                </button>
                                <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="flex-1 border border-gray-300 px-6 py-3 rounded-lg hover:bg-gray-100 transition-colors font-medium">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}

                {loading ? (
                    <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>
                ) : addresses.length === 0 ? (
                    <motion.div
                        className="bg-white rounded-xl shadow p-12 text-center border border-dashed border-gray-300"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5 }}
                    >
                        <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 text-lg">No company details saved.</p>
                        <button onClick={() => setShowForm(true)} className="text-blue-600 hover:underline mt-2">Add Company Profile</button>
                    </motion.div>
                ) : (
                    <motion.div
                        className="grid gap-6"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ staggerChildren: 0.1 }}
                    >
                        <AnimatePresence>
                            {addresses.map(addr => (
                                <motion.div
                                    key={addr._id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20, scale: 0.95 }}
                                    transition={{ duration: 0.4 }}
                                    className="bg-white rounded-xl shadow-md p-6 border-l-4 border-l-indigo-500 hover:shadow-lg transition-shadow"
                                    layout
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900 flex items-center">
                                                <Briefcase className="w-5 h-5 mr-2 text-indigo-600" />
                                                {addr.companyName}
                                            </h3>
                                            <p className="text-sm text-gray-500 mt-1 mb-3">GST: <span className="font-mono font-medium text-gray-700">{addr.gstNumber}</span></p>

                                            <div className="space-y-1 text-sm text-gray-600">
                                                <p><span className="font-semibold">Contact:</span> {addr.fullName}</p>
                                                <p><span className="font-semibold">Email:</span> {addr.email} | <span className="font-semibold">Phone:</span> {addr.phone}</p>
                                                <p className="mt-2 text-gray-800 bg-gray-50 p-2 rounded">{addr.address}, {addr.city}, {addr.district}, {addr.state} - {addr.pincode}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEdit(addr)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit2 size={18} /></button>
                                            <button onClick={() => handleDelete(addr._id)} className="p-2 text-red-600 hover:bg-red-50 rounded" title="Delete"><Trash2 size={18} /></button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default MyCompanyDetailsPage;
