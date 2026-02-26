import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, MapPin, Phone, Mail, ArrowLeft, Home, Briefcase, Tag } from 'lucide-react';
import { getAddresses, saveAddress, deleteAddress } from '../api/user.js';
import { useToast } from '../context/ToastContext';
import { useModal } from '../context/ModalContext';
import Pagination from '../admin/Pagination.jsx';

// Define offset for sticky header height (approx 60px)
const HEADER_OFFSET = 60;

// Helper function to render address label icon
const AddressLabelIcon = ({ label }) => {
  switch (label.toLowerCase()) {
    case 'home':
      return <Home className="w-4 h-4 text-blue-600" />;
    case 'work':
      return <Briefcase className="w-4 h-4 text-blue-600" />;
    case 'company':
      return <Briefcase className="w-4 h-4 text-blue-600" />;
    default:
      return <Tag className="w-4 h-4 text-blue-600" />;
  }
};

const AddressesPage = ({ onBack }) => {
  const { success, error: toastError } = useToast();
  const { confirm } = useModal();
  const [addresses, setAddresses] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const formRef = useRef(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    addressLabel: 'home',
    isDefault: false
  });
  const [formErrors, setFormErrors] = useState({});

  const indianStates = useMemo(() => [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry'
  ], []);

  useEffect(() => {
    loadAddresses();
  }, []);

  // Auto-fill city and district from PIN code
  useEffect(() => {
    let timeoutId;
    if (formData.pincode && formData.pincode.length === 6) {
      timeoutId = setTimeout(async () => {
        try {
          const res = await fetch(`https://api.postalpincode.in/pincode/${formData.pincode}`);
          const data = await res.json();
          const info = Array.isArray(data) ? data[0] : null;
          if (info && info.Status === 'Success' && Array.isArray(info.PostOffice) && info.PostOffice.length > 0) {
            const offices = info.PostOffice;
            const mainSO = offices.find(o => o.BranchType === 'Sub Office' && o.DeliveryStatus === 'Delivery')
              || offices.find(o => o.BranchType === 'Sub Office')
              || offices[0];
            const detectedCity = (mainSO && (mainSO.Block || mainSO.Name || mainSO.District)) || '';
            const detectedDistrict = (mainSO && mainSO.District) || '';
            setFormData(prev => ({
              ...prev,
              city: detectedCity || prev.city,
              district: detectedDistrict || prev.district,
              state: 'Tamil Nadu'
            }));
            setFormErrors(prev => ({ ...prev, pincode: '' }));
          } else {
            setFormErrors(prev => ({ ...prev, pincode: 'Could not resolve details from PIN code' }));
          }
        } catch (err) {
          setFormErrors(prev => ({ ...prev, pincode: 'Failed to lookup PIN code' }));
        }
      }, 400);
    }
    return () => clearTimeout(timeoutId);
  }, [formData.pincode]);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const data = await getAddresses();
      setAddresses(data.addresses || []);
    } catch (error) {
      // console.error('Error loading addresses:', error);
      toastError('Failed to load addresses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, type, checked } = e.target;
    let { value } = e.target;

    if (type === 'checkbox') {
      setFormData({
        ...formData,
        [name]: checked
      });
    } else {
      if (name === 'phone') {
        value = (value || '').replace(/\D/g, '').slice(0, 10);
      }
      if (name === 'pincode') {
        value = (value || '').replace(/\D/g, '').slice(0, 6);
      }
      setFormData({
        ...formData,
        [name]: value
      });
    }

    setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    const phoneRegex = /^\d{10}$/;
    const pinRegex = /^\d{6}$/;

    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!emailRegex.test(formData.email)) errors.email = 'Enter a valid email';
    if (!formData.phone.trim()) errors.phone = 'Phone number is required';
    else if (!phoneRegex.test(formData.phone)) errors.phone = 'Enter a valid 10-digit phone number';
    if (!formData.address.trim()) errors.address = 'Street address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.district.trim()) errors.district = 'District is required';
    if (!formData.state.trim()) errors.state = 'State is required';
    if (!formData.pincode.trim()) errors.pincode = 'PIN code is required';
    else if (!pinRegex.test(formData.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const isValid = validateForm();
    if (!isValid) {
      return;
    }

    // Check for changes if editing
    if (editingAddress) {
      const nameParts = (editingAddress.fullName || '').split(' ');
      const originalFirstName = nameParts[0] || '';
      const originalLastName = nameParts.slice(1).join(' ') || '';

      const hasChanges =
        formData.firstName !== originalFirstName ||
        formData.lastName !== originalLastName ||
        formData.email !== (editingAddress.email || '') ||
        formData.phone !== (editingAddress.phone || '') ||
        formData.address !== (editingAddress.address || '') ||
        formData.city !== (editingAddress.city || '') ||
        formData.district !== (editingAddress.district || '') ||
        formData.state !== (editingAddress.state || 'Tamil Nadu') ||
        formData.pincode !== (editingAddress.pincode || '') ||
        formData.addressLabel !== (editingAddress.label || 'home') ||
        formData.isDefault !== (editingAddress.isDefault || false);

      if (!hasChanges) {
        success('No changes made');
        setShowForm(false);
        setEditingAddress(null);
        setFormData({
          firstName: '',
          lastName: '',
          email: '',
          phone: '',
          address: '',
          city: '',
          district: '',
          state: 'Tamil Nadu',
          pincode: '',
          addressLabel: 'home',
          isDefault: false
        });
        setFormErrors({});
        return;
      }
    }

    try {
      const addressData = {
        label: formData.addressLabel,
        fullName: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode,
        isDefault: formData.isDefault,
        _id: editingAddress?._id
      };

      await saveAddress(addressData);
      await loadAddresses();
      setShowForm(false);
      setEditingAddress(null);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        district: '',
        state: 'Tamil Nadu',
        pincode: '',
        addressLabel: 'home',
        isDefault: false
      });
      setFormErrors({});
      success('Address saved successfully!');
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
    } catch (error) {
      // console.error('Error saving address:', error);
      toastError(error.message || 'Failed to save address. Please try again.');
    }
  };

  const handleEdit = (address) => {
    setEditingAddress(address);
    const nameParts = (address.fullName || '').split(' ');
    setFormData({
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: address.email || '',
      phone: address.phone || '',
      address: address.address || '',
      city: address.city || '',
      district: address.district || '',
      state: address.state || 'Tamil Nadu',
      pincode: address.pincode || '',
      addressLabel: address.label || 'home',
      isDefault: address.isDefault || false
    });
    setFormErrors({});
    setShowForm(true);

    // FIX: Scroll to the top of the form, accounting for the sticky header
    setTimeout(() => {
      // Scroll to the top of the page since the form is at the top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const handleDelete = async (addressId) => {
    const isConfirmed = await confirm({
      title: 'Delete Address',
      message: 'Are you sure you want to delete this address?',
      type: 'danger',
      confirmText: 'Delete'
    });
    if (!isConfirmed) return;
    try {
      await deleteAddress(addressId);
      await loadAddresses();
      success('Address deleted successfully');
    } catch (error) {
      // console.error('Error deleting address:', error);
      toastError(error.message || 'Failed to delete address. Please try again.');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingAddress(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      district: '',
      state: 'Tamil Nadu',
      pincode: '',
      addressLabel: 'home',
      isDefault: false
    });
    setFormErrors({});
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-4">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div
            className="flex justify-center items-center h-64"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Header - Made sticky and adjusted padding for 320px view */}
      <motion.div
        className="sticky top-0 z-10 bg-white shadow-md border-b"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-16">
            <button
              onClick={onBack}
              // Simplified look for back button on mobile (icon-focused)
              className="flex items-center text-gray-600 hover:text-gray-900 transition-all duration-300 text-xs sm:text-sm md:text-base group rounded-lg px-2 py-1 sm:px-4 sm:py-2 hover:bg-gray-100/80"
            >
              <ArrowLeft className="w-5 h-5 mr-1 group-hover:-translate-x-0.5 transition-transform" />
              <span className="hidden sm:inline font-medium">Back</span>
            </button>

            <h1 className="text-base md:text-lg font-bold text-gray-900 text-center flex-1">
              My Addresses
            </h1>

            <button
              onClick={() => {
                setShowForm(true);
                setEditingAddress(null);
                setFormData({
                  firstName: '',
                  lastName: '',
                  email: '',
                  phone: '',
                  address: '',
                  city: '',
                  district: '',
                  state: 'Tamil Nadu',
                  pincode: '',
                  addressLabel: 'home',
                  isDefault: false
                });
                setFormErrors({});
                setFormErrors({});
                // FIX: Scroll to the top of the page
                setTimeout(() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 100);
              }}
              // Primary CTA with improved mobile padding/text
              className="flex items-center gap-1 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2 rounded-lg transition-all duration-300 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg"
            >
              <Plus className="w-4 h-4 transition-transform duration-300" />
              <span className="hidden sm:inline relative z-10">Add New Address</span>
              <span className="inline sm:hidden relative z-10">Add New</span>
            </button>
          </div>
        </div>
      </motion.div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-xl shadow-xl p-6 mb-8 border border-gray-200"
            ref={formRef}
          >
            <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-3">
              {editingAddress ? 'Edit Address' : 'Add New Address'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* First Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="First Name"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.firstName ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.firstName && <p className="text-xs text-red-600 mt-1">{formErrors.firstName}</p>}
                </div>
                {/* Last Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Last Name"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.lastName ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.lastName && <p className="text-xs text-red-600 mt-1">{formErrors.lastName}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Email Address"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.email ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.email && <p className="text-xs text-red-600 mt-1">{formErrors.email}</p>}
                </div>
                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-red-500">*</span></label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Phone Number"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.phone ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.phone && <p className="text-xs text-red-600 mt-1">{formErrors.phone}</p>}
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="address"
                  placeholder="Street Address, Building, Area"
                  value={formData.address}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.address ? 'border-red-500' : 'border-gray-300'}`}
                  required
                />
                {formErrors.address && <p className="text-xs text-red-600 mt-1">{formErrors.address}</p>}
              </div>

              {/* City & District */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="city"
                    placeholder="City"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.city ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.city && <p className="text-xs text-red-600 mt-1">{formErrors.city}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">District <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="district"
                    placeholder="District"
                    value={formData.district}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.district ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.district && <p className="text-xs text-red-600 mt-1">{formErrors.district}</p>}
                </div>
              </div>

              {/* State & PIN Code */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State <span className="text-red-500">*</span></label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.state ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  >
                    {indianStates.map((state) => (
                      <option key={state} value={state} disabled={state !== 'Tamil Nadu'}>
                        {state}
                      </option>
                    ))}
                  </select>
                  {formErrors.state && <p className="text-xs text-red-600 mt-1">{formErrors.state}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PIN Code <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="pincode"
                    placeholder="PIN Code"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.pincode ? 'border-red-500' : 'border-gray-300'}`}
                    required
                  />
                  {formErrors.pincode && <p className="text-xs text-red-600 mt-1">{formErrors.pincode}</p>}
                </div>
              </div>

              {/* Address Label & Default Checkbox - Visually grouped */}
              <div className="p-4 bg-blue-50/50 rounded-lg border border-blue-100 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address Label</label>
                  <select
                    name="addressLabel"
                    value={formData.addressLabel}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 transition-all duration-300"
                  >
                    <option value="home">🏠 Home</option>
                    <option value="work">🏢 Work</option>
                    <option value="company">💼 Company</option>
                    <option value="other">📍 Other</option>
                  </select>
                </div>

                <label className="flex items-center cursor-pointer group">
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={formData.isDefault}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="ml-2 text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                    Set as default address
                  </span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-all duration-300 font-bold hover:scale-[1.01] shadow-md hover:shadow-lg"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 border border-gray-300 px-6 py-3 rounded-lg hover:bg-gray-100 transition-all duration-300 font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {addresses.length === 0 ? (
          <motion.div
            className="bg-white rounded-xl shadow-xl p-12 text-center border border-gray-200"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4 text-lg font-medium">No saved addresses yet</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-blue-600 hover:text-blue-700 font-semibold transition-all duration-300"
            >
              + Add your first address
            </button>
          </motion.div>
        ) : (
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ staggerChildren: 0.1 }}
          >
            <AnimatePresence>
              {addresses
                .slice((currentPage - 1) * 5, currentPage * 5)
                .map((address, index) => (
                  <motion.div
                    key={address._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    transition={{ duration: 0.4 }}
                    className="bg-white rounded-xl shadow-lg p-5 border border-gray-200 transition-all duration-300 hover:shadow-xl"
                    layout
                  >

                    {/* Header: Label and Default Badge */}
                    <div className="flex items-center justify-between border-b pb-3 mb-3">
                      <div className="flex items-center gap-3">
                        {/* Address Label */}
                        <span className="flex items-center gap-1 text-sm font-semibold text-blue-800 bg-blue-100/70 px-3 py-1 rounded-full">
                          <AddressLabelIcon label={address.label} />
                          <span className="capitalize">{address.label}</span>
                        </span>
                      </div>

                      {/* Default Badge */}
                      {address.isDefault && (
                        <span className="text-xs font-bold text-green-700 bg-green-100 px-3 py-1 rounded-full border border-green-200">
                          DEFAULT
                        </span>
                      )}
                    </div>

                    {/* Body: Address Details */}
                    <div className="space-y-3 text-gray-700 text-sm">
                      <h3 className="font-bold text-base text-gray-900">{address.fullName}</h3>

                      {/* Full Address */}
                      <div className="flex items-start space-x-2">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-500" />
                        <p className="flex-1 leading-relaxed">
                          {address.address}, {address.city}, {address.district}, {address.state} - <span className="font-medium text-gray-900">{address.pincode}</span>
                        </p>
                      </div>

                      {/* Phone & Email */}
                      <div className="flex flex-col sm:flex-row sm:space-x-4 space-y-2 sm:space-y-0 pt-1 border-t border-dashed mt-3">
                        <div className="flex items-center space-x-2">
                          <Phone className="w-4 h-4 text-green-600" />
                          <span>{address.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-purple-600" />
                          <span>{address.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Footer: Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t mt-4">
                      <button
                        onClick={() => handleEdit(address)}
                        className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-3 py-2 rounded-lg transition-all duration-200"
                        title="Edit address"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(address._id)}
                        className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-lg transition-all duration-200"
                        title="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    </div>

                  </motion.div>
                ))}
            </AnimatePresence>
            {/* Pagination Control */}
            {Math.ceil(addresses.length / 5) > 1 && (
              <div className="mt-8 flex justify-center">
                <Pagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(addresses.length / 5)}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AddressesPage;