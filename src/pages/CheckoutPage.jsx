import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CreditCard, Truck, Shield, MapPin, Edit2, Trash2, Plus, Home, Briefcase, Tag, Zap } from 'lucide-react';
import { createOrder, isAuthenticated, getAddresses, saveAddress, deleteAddress } from '../api/user.js';
import { createRazorpayOrder, verifyRazorpayPayment } from '../api/payment.js';
import { getHandleCharges, fetchPincodeDetails } from '../api/product.js';
import { useToast } from '../context/ToastContext';
import { useModal } from '../context/ModalContext';
import { calculateOrderSummary, getProductDisplayData, calculateDistance, calculateTotalWeight } from '../utils/cartUtils';
import CompanyDetailsForm from '../components/CompanyDetailsForm.jsx';

const CheckoutPage = ({ items, onOrderComplete, onBack }) => {
  const { success, error, warning } = useToast();
  const { confirm } = useModal();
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
    paymentMethod: '',
    // New address fields
    saveAddress: false,
    addressLabel: 'home',
    setAsDefault: false,
    // Billing Address
    sameAsShipping: false,
    billingFirstName: '',
    billingLastName: '',
    billingEmail: '',
    billingPhone: '',
    billingAddress: '',
    billingCity: '',
    billingDistrict: '',
    billingState: 'Tamil Nadu',
    billingPincode: '',
    saveBillingAddress: false,

    billingAddressLabel: 'home',
    // Bulk Order / Company Fields
    companyName: '',
    companyGst: '',
    contactPerson: ''
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Address management states
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [shippingAddresses, setShippingAddresses] = useState([]); // Separate state for shipping selection
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [selectedBillingAddressId, setSelectedBillingAddressId] = useState(null); // Track selected billing address
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [handleCharges, setHandleCharges] = useState([]);

  // Shipping Calculation State
  const [shippingDistance, setShippingDistance] = useState(0);
  const [shippingWeight, setShippingWeight] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const HUB_LAT = 9.5872;  // Virudhunagar
  const HUB_LONG = 77.9634; // Virudhunagar

  useEffect(() => {
    getHandleCharges().then(setHandleCharges).catch(err => console.error(err));
  }, []);

  // Calculate Shipping Charge (Weight & Distance)
  useEffect(() => {
    const calcShipping = async () => {
      // 1. Calculate Weight
      const totalWeight = calculateTotalWeight(items);
      setShippingWeight(totalWeight);

      // 2. Calculate Distance (if pincode is valid)
      if (formData.pincode && formData.pincode.length === 6) {
        setIsCalculatingShipping(true);
        try {
          const res = await fetchPincodeDetails(formData.pincode);
          if (res.success && res.data) {
            const { latitude, longitude } = res.data;
            const dist = calculateDistance(HUB_LAT, HUB_LONG, latitude, longitude);
            setShippingDistance(dist);

            // 3. Calculate Cost: (Weight * 10) + (Distance * 3)
            // Ensure minimums? The user said simple formula.
            const cost = (totalWeight * 10) + (dist * 3);
            setShippingCost(Math.round(cost));
          } else {
            // Fallback or error?
            // Maybe API call failed or pincode not in DB.
            // setShippingDistance(0);
            // setShippingCost(0); 
            // Keep previous or reset? Resetting is safer to avoid showing wrong cost.
            // Only reset if it looks like a NEW attempt
            setShippingDistance(0);
            setShippingCost(0);
          }
        } catch (err) {
          console.error("Shipping calc error:", err);
          setShippingDistance(0);
          setShippingCost(0);
        } finally {
          setIsCalculatingShipping(false);
        }
      } else {
        setShippingDistance(0);
        setShippingCost(0);
      }
    };

    const timeoutId = setTimeout(calcShipping, 800); // Debounce
    return () => clearTimeout(timeoutId);
  }, [formData.pincode, items]);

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

  // Load saved addresses on mount
  useEffect(() => {
    const loadAddresses = async () => {
      if (!isAuthenticated()) {
        setIsLoadingAddresses(false);
        setShowAddressForm(true); // Show form if not authenticated
        return;
      }

      try {
        const response = await getAddresses();
        if (response.addresses && Array.isArray(response.addresses)) {
          // Filter out temporary addresses for display
          const permanentAddresses = response.addresses.filter(addr => !addr.isTemporary);
          setSavedAddresses(permanentAddresses);

          // Filter out 'billing' labeled addresses for Shipping selection
          const shippingCandidates = permanentAddresses.filter(addr => addr.label !== 'billing');
          setShippingAddresses(shippingCandidates);

          if (permanentAddresses.length === 0) {
            // No saved addresses, show form
            setShowAddressForm(true);
          } else {
            // 1. Handle Shipping Address Auto-selection
            const defaultShippingAddr = shippingCandidates.find(addr => addr.isDefault);
            if (defaultShippingAddr) {
              setSelectedAddressId(defaultShippingAddr._id);
              populateFormFromAddress(defaultShippingAddr);
            } else if (shippingCandidates.length > 0) {
              const firstAddr = shippingCandidates[0];
              setSelectedAddressId(firstAddr._id);
              populateFormFromAddress(firstAddr);
            }
            if (shippingCandidates.length > 0) setShowAddressForm(false);

            // 2. Handle Billing Address Auto-selection
            // Find an address marked as default billing OR labeled as 'billing'
            const defaultBillingAddr = permanentAddresses.find(addr => addr.isDefaultBilling || addr.label === 'billing');

            if (defaultBillingAddr) {
              // If we found a specific billing address, uncheck 'Same as shipping' and pre-fill
              setSelectedBillingAddressId(defaultBillingAddr._id); // Track the billing address ID
              setFormData(prev => ({
                ...prev,
                sameAsShipping: false,
                billingFirstName: defaultBillingAddr.fullName.split(' ')[0] || '',
                billingLastName: defaultBillingAddr.fullName.split(' ').slice(1).join(' ') || '',
                billingEmail: defaultBillingAddr.email,
                billingPhone: defaultBillingAddr.phone,
                billingAddress: defaultBillingAddr.address,
                billingCity: defaultBillingAddr.city,
                billingDistrict: defaultBillingAddr.district,
                billingState: defaultBillingAddr.state,
                billingPincode: defaultBillingAddr.pincode,
                billingAddressLabel: 'billing',
                saveBillingAddress: true // Assume we want to keep using/updating it
              }));
            } else if (permanentAddresses.length > 0) {
              // If user has saved addresses but NONE are explicit billing addresses, 
              // assume they prefer "Same as Shipping" (common behavior).
              setFormData(prev => ({ ...prev, sameAsShipping: true }));
            }
          }
        }
      } catch (error) {
        // console.error('Failed to load addresses:', error);
        setShowAddressForm(true); // Show form on error
      } finally {
        setIsLoadingAddresses(false);
      }
    };

    loadAddresses();
  }, []);

  const populateFormFromAddress = (address) => {
    const nameParts = (address.fullName || '').split(' ');
    setFormData(prev => ({
      ...prev,
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: address.email || prev.email || '', // Use address email or keep existing
      phone: address.phone,
      address: address.address,
      city: address.city,
      district: address.district,
      state: address.state,
      pincode: address.pincode,
      paymentMethod: prev.paymentMethod,
      saveAddress: true, // Assume saved addresses should be re-saved if edited
      addressLabel: address.label,

      setAsDefault: address.isDefault,
      companyName: address.companyName || '', // ✅ Load saved company info
      companyGst: address.gstNumber || ''     // ✅ Load saved GST info
    }));

    // Auto-enable business order if GST number is present in saved address
    if (address.gstNumber) {
      setIsBusinessOrder(true);
    } else {
      setIsBusinessOrder(false);
    }
  };

  const handleAddressSelect = (addressId) => {
    setSelectedAddressId(addressId);
    const selected = savedAddresses.find(addr => addr._id === addressId);
    if (selected) {
      populateFormFromAddress(selected);
      setShowAddressForm(false); // Hide form when selecting an existing address
    }
  };

  const handleAddNewAddress = () => {
    setSelectedAddressId(null);
    setFormData(prev => ({
      ...prev,
      firstName: '',
      lastName: '',
      phone: '',
      address: '',
      city: '',
      district: '',
      pincode: '',
      saveAddress: true, // Default to saving new address
      addressLabel: 'home',

      setAsDefault: false,
      companyName: '',
      companyGst: ''
    }));
    setShowAddressForm(true);
  };

  const handleDeleteAddress = async (addressId) => {
    const isConfirmed = await confirm({
      title: 'Delete Address',
      message: 'Are you sure you want to delete this address?',
      type: 'danger',
      confirmText: 'Delete'
    });

    if (!isConfirmed) return;

    try {
      const response = await deleteAddress(addressId);
      if (response.addresses) {
        // Check if deleted address was a billing address
        const deletedAddress = savedAddresses.find(addr => addr._id === addressId);
        const wasBillingAddress = deletedAddress && (deletedAddress.label === 'billing' || deletedAddress.isDefaultBilling);

        // Filter out temporary addresses
        const permanentAddresses = response.addresses.filter(addr => !addr.isTemporary);
        setSavedAddresses(permanentAddresses);

        // Filter for shipping list
        const shippingCandidates = permanentAddresses.filter(addr => addr.label !== 'billing');
        setShippingAddresses(shippingCandidates);

        // Handle shipping address deletion
        if (selectedAddressId === addressId) {
          setSelectedAddressId(null);

          if (permanentAddresses.length === 0) {
            setShowAddressForm(true);
            // Clear form data
            setFormData(prev => ({
              ...prev,
              firstName: '', lastName: '', phone: '', address: '', city: '', district: '', pincode: '',
              saveAddress: true, addressLabel: 'home', setAsDefault: false
            }));
          } else {
            // Select first available shipping address
            const firstShippingAddr = shippingCandidates.length > 0 ? shippingCandidates[0] : permanentAddresses[0];
            if (firstShippingAddr) {
              setSelectedAddressId(firstShippingAddr._id);
              populateFormFromAddress(firstShippingAddr);
              setShowAddressForm(false);
            } else {
              setShowAddressForm(true);
            }
          }
        }

        // Handle billing address deletion
        if (selectedBillingAddressId === addressId || wasBillingAddress) {
          setSelectedBillingAddressId(null);
          // Clear billing form data if it was the current billing address
          if (selectedBillingAddressId === addressId) {
            setFormData(prev => ({
              ...prev,
              billingFirstName: '',
              billingLastName: '',
              billingEmail: '',
              billingPhone: '',
              billingAddress: '',
              billingCity: '',
              billingDistrict: '',
              billingState: 'Tamil Nadu',
              billingPincode: '',
              billingAddressLabel: 'home',
              saveBillingAddress: false
            }));
          }
        }
      }

      success('Address deleted successfully!');
    } catch (err) {
      // console.error('Failed to delete address:', error);
      error(`Failed to delete address: ${err.message}`);
    }
  };

  const handleEditAddress = (addressId) => {
    setSelectedAddressId(addressId);
    const selected = savedAddresses.find(addr => addr._id === addressId);
    if (selected) {
      populateFormFromAddress(selected);
      setFormData(prev => ({
        ...prev,
        saveAddress: true, // Enable save mode for editing
        addressLabel: selected.label,
        setAsDefault: selected.isDefault
      }));
    }
    setShowAddressForm(true);
  };

  const { subtotal, shipping: handlingCharge, tax, total: baseTotal, roundOff } = calculateOrderSummary(items, formData.state, handleCharges);

  // Final Total = Base Total (Subtotal + Handling + Tax) + Shipping Cost
  // Note: baseTotal from calculateOrderSummary already includes Handling (as 'shipping' var there).
  // We need to display Shipping Charge separately.

  const total = baseTotal + shippingCost;
  const roundedTotal = Math.round(total);
  // Re-calculate roundOff based on new total if needed, or just accept the tiny diff?
  // calculateOrderSummary does its own rounding. Let's trust its sub-parts but we added shippingCost.
  // Actually, let's just sum components for cleaner display:
  const finalGrandTotalBase = subtotal + handlingCharge + tax + shippingCost;
  const finalRoundedTotal = Math.round(finalGrandTotalBase);
  const finalRoundOff = finalRoundedTotal - finalGrandTotalBase;

  const canPayOnline = useMemo(() => {
    return items.every((item) => {
      const p = item.product || item.raw || item;
      return p?.payment?.isOnline !== false;
    });
  }, [items]);

  const canPayCOD = useMemo(() => {
    return items.every((item) => {
      const p = item.product || item.raw || item;
      return p?.payment?.isCOD !== false;
    });
  }, [items]);

  // ✅ Business Bulk Order State
  const [isBusinessOrder, setIsBusinessOrder] = useState(false);

  // Auto-enable business order if any item has bulk discount applied
  const hasBulkItems = useMemo(() => items.some(item => item['bulk-discount-applied']), [items]);
  const hasHighQuantity = useMemo(() => items.some(item => item.quantity > 20), [items]);

  useEffect(() => {
    if (hasBulkItems || hasHighQuantity) {
      setIsBusinessOrder(true);
      setFormData(prev => ({ ...prev, sameAsShipping: true })); // Enforce single address
    }
  }, [hasBulkItems, hasHighQuantity]);

  // When manually toggling isBusinessOrder, enforce sameAsShipping
  useEffect(() => {
    if (isBusinessOrder) {
      setFormData(prev => ({ ...prev, sameAsShipping: true }));
    }
  }, [isBusinessOrder]);

  const handleInputChange = (e) => {
    const { name, type, checked } = e.target;
    let { value } = e.target;

    if (type === 'checkbox') {
      // When checking or unchecking "sameAsShipping", handle address selection
      if (name === 'sameAsShipping') {
        setSelectedAddressId(null);
        setShowAddressForm(true);

        // If checking the checkbox (billing same as shipping), clear billing address selection
        if (checked) {
          setSelectedBillingAddressId(null);
        }

        // If checking the checkbox, use current billing form fields to populate shipping form
        if (checked) {
          setFormData(prev => {
            // Check if billing fields are already filled
            const hasBillingData = prev.billingFirstName || prev.billingLastName || prev.billingAddress;

            if (hasBillingData) {
              // Use current billing form fields to populate shipping form
              return {
                ...prev,
                sameAsShipping: checked,
                firstName: prev.billingFirstName || '',
                lastName: prev.billingLastName || '',
                email: prev.billingEmail || prev.email || '',
                phone: prev.billingPhone || '',
                address: prev.billingAddress || '',
                city: prev.billingCity || '',
                district: prev.billingDistrict || '',
                state: prev.billingState || prev.state || 'Tamil Nadu',
                pincode: prev.billingPincode || '',
                addressLabel: prev.addressLabel || 'home',
                saveAddress: prev.saveAddress,
                setAsDefault: prev.setAsDefault
              };
            } else {
              // No billing data in form, try to fetch from saved billing address
              const billingAddress = savedAddresses.find(addr =>
                addr.isDefaultBilling || addr.label === 'billing'
              );

              if (billingAddress) {
                const nameParts = (billingAddress.fullName || '').split(' ');
                return {
                  ...prev,
                  sameAsShipping: checked,
                  firstName: nameParts[0] || '',
                  lastName: nameParts.slice(1).join(' ') || '',
                  email: billingAddress.email || prev.email || '',
                  phone: billingAddress.phone,
                  address: billingAddress.address,
                  city: billingAddress.city,
                  district: billingAddress.district,
                  state: billingAddress.state,
                  pincode: billingAddress.pincode,
                  addressLabel: billingAddress.label === 'billing' ? 'home' : billingAddress.label,
                  saveAddress: true,
                  setAsDefault: billingAddress.isDefault
                };
              } else {
                // No billing data available, just update checkbox
                return {
                  ...prev,
                  sameAsShipping: checked
                };
              }
            }
          });
        } else {
          // Unchecking - just update checkbox state
          setFormData(prev => ({
            ...prev,
            sameAsShipping: checked
          }));
        }
      } else {
        // Other checkboxes
        setFormData(prev => ({
          ...prev,
          [name]: checked
        }));
      }
    } else {
      if (name === 'phone' || name === 'billingPhone') {
        value = (value || '').replace(/\D/g, '').slice(0, 10);
      }
      if (name === 'pincode' || name === 'billingPincode') {
        value = (value || '').replace(/\D/g, '').slice(0, 6);
      }
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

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
              // Force state to Tamil Nadu or keep previous if needed, but strictly we only want TN.
              // If we want to strictly enforce Tamil Nadu:
              state: 'Tamil Nadu'
            }));

            if (mainSO.State && mainSO.State !== 'Tamil Nadu') {
              setFormErrors(prev => ({ ...prev, pincode: 'We currently only deliver to Tamil Nadu' }));
            } else {
              setFormErrors(prev => ({ ...prev, pincode: '' }));
            }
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

  // Auto-fill Billing city and district from PIN code
  useEffect(() => {
    let timeoutId;
    if (formData.billingPincode && formData.billingPincode.length === 6 && !formData.sameAsShipping) {
      timeoutId = setTimeout(async () => {
        try {
          const res = await fetch(`https://api.postalpincode.in/pincode/${formData.billingPincode}`);
          const data = await res.json();
          const info = Array.isArray(data) ? data[0] : null;
          if (info && info.Status === 'Success' && Array.isArray(info.PostOffice) && info.PostOffice.length > 0) {
            const offices = info.PostOffice;
            const mainSO = offices.find(o => o.BranchType === 'Sub Office' && o.DeliveryStatus === 'Delivery')
              || offices.find(o => o.BranchType === 'Sub Office')
              || offices[0];
            const detectedCity = (mainSO && (mainSO.Block || mainSO.Name || mainSO.District)) || '';
            const detectedDistrict = (mainSO && mainSO.District) || '';
            const detectedState = (mainSO && mainSO.State) || '';

            setFormData(prev => ({
              ...prev,
              billingCity: detectedCity || prev.billingCity,
              billingDistrict: detectedDistrict || prev.billingDistrict,
              billingState: detectedState || prev.billingState
            }));

            setFormErrors(prev => ({ ...prev, billingPincode: '' }));
          } else {
            setFormErrors(prev => ({ ...prev, billingPincode: 'Could not resolve details from PIN code' }));
          }
        } catch (err) {
          setFormErrors(prev => ({ ...prev, billingPincode: 'Failed to lookup PIN code' }));
        }
      }, 400);
    }
    return () => clearTimeout(timeoutId);
  }, [formData.billingPincode, formData.sameAsShipping]);

  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    const phoneRegex = /^\d{10}$/;
    const pinRegex = /^\d{6}$/;

    // Conditional Validation: Business vs Retail
    if (isBusinessOrder) {
      if (!formData.contactPerson.trim()) errors.contactPerson = 'Contact Person Name is required';
      if (!formData.companyName.trim()) errors.companyName = 'Company Name is required for bulk orders';
      if (!formData.companyGst.trim()) errors.companyGst = 'GST Number is required for bulk orders';
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (formData.companyGst && !gstRegex.test(formData.companyGst)) errors.companyGst = 'Invalid GST Number format';
    } else {
      if (!formData.firstName.trim()) errors.firstName = 'First name is required';
      if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    }

    // Common fields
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

    if (!formData.sameAsShipping && !isBusinessOrder) {
      if (!formData.billingFirstName.trim()) errors.billingFirstName = 'First name is required';
      if (!formData.billingLastName.trim()) errors.billingLastName = 'Last name is required';
      if (!formData.billingEmail.trim()) errors.billingEmail = 'Email is required';
      else if (!emailRegex.test(formData.billingEmail)) errors.billingEmail = 'Enter a valid email';
      if (!formData.billingPhone.trim()) errors.billingPhone = 'Phone number is required';
      else if (!phoneRegex.test(formData.billingPhone)) errors.billingPhone = 'Enter a valid 10-digit phone number';
      if (!formData.billingAddress.trim()) errors.billingAddress = 'Street address is required';
      if (!formData.billingCity.trim()) errors.billingCity = 'City is required';
      if (!formData.billingDistrict.trim()) errors.billingDistrict = 'District is required';
      if (!formData.billingState.trim()) errors.billingState = 'State is required';
      if (!formData.billingPincode.trim()) errors.billingPincode = 'PIN code is required';
      else if (!pinRegex.test(formData.billingPincode)) errors.billingPincode = 'Enter a valid 6-digit PIN code';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPayment = async (orderData, amount = roundedTotal) => {
    const res = await loadRazorpayScript();

    if (!res) {
      error('Razorpay SDK failed to load. Are you online?');
      return;
    }

    try {
      // 1. Create Order on Backend
      const order = await createRazorpayOrder(amount);

      if (!order.success) {
        throw new Error(order.message || 'Failed to create payment order');
      }

      // 2. Initialize Razorpay Options
      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'India Electrical & Electronics',
        description: 'Order Payment',
        order_id: order.orderId,
        handler: async (response) => {
          try {
            // 3. Verify Payment on Backend
            const verification = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            if (verification.success) {
              // 4. Place actual order in DB
              const finalOrderData = {
                ...orderData,
                paymentDetails: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                },
                status: 'confirmed'
              };

              const dbResponse = await createOrder(finalOrderData);
              if (dbResponse.success) {
                onOrderComplete();
                success(`Payment successful! Order placed. ID: ${dbResponse.orderId}`);
              } else {
                error('Payment verified but failed to save order. Contact support.');
              }
            } else {
              error('Payment verification failed');
            }
          } catch (err) {
            error(`Verification error: ${err.message}`);
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          contact: formData.phone
        },
        theme: {
          color: '#334155' // Updated to match primary slate blue theme
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            warning('Payment cancelled by user.');
          }
        }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

    } catch (err) {
      error(`Razorpay Error: ${err.message}`);
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const isValid = validateForm();
    if (!isValid) {
      setIsProcessing(false);
      return;
    }

    try {
      if (!isAuthenticated()) {
        warning('Please log in to place an order.');
        setIsProcessing(false);
        return;
      }

      let addressIdToUse = selectedAddressId;
      const fullName = (isBusinessOrder && formData.contactPerson)
        ? formData.contactPerson
        : `${formData.firstName} ${formData.lastName}`.trim();

      const addressData = {
        label: isBusinessOrder ? 'company' : formData.addressLabel,
        fullName: fullName,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode,
        isDefault: formData.setAsDefault,
        companyName: isBusinessOrder ? formData.companyName : null, // ✅ Include if business bulk
        gstNumber: isBusinessOrder ? formData.companyGst : null,    // ✅ Include if business bulk
        _id: selectedAddressId || undefined,
      };

      // Decide if we are saving/updating (permanent) or creating a temporary address
      let isTemporary = false;
      if (selectedAddressId) {
        // Address is selected (must be a permanent one from savedAddresses filter)
        // Always update it with current form values to ensure fullName is correct for the order
        addressData._id = selectedAddressId;
        // If saveAddress is false, make it temporary so it doesn't overwrite the saved address permanently
        if (!formData.saveAddress) {
          isTemporary = true;
        }
      } else {
        // No address selected (new address).
        // If saveAddress is false, it's temporary for this order.
        if (!formData.saveAddress) {
          isTemporary = true;
        }
      }

      addressData.isTemporary = isTemporary;

      // Always save/update the address with current form values to ensure fullName is correct
      // This ensures the order will have the correct fullName matching the form fields
      try {
        const response = await saveAddress(addressData);

        if (response.addresses && response.addresses.length > 0) {
          // Find the address that matches the one we just processed
          const processedAddress = response.addresses.find(a =>
            a.pincode === formData.pincode &&
            a.address === formData.address &&
            a.phone === formData.phone
          );
          if (processedAddress) {
            addressIdToUse = processedAddress._id;
          } else {
            // Fallback: use the last address created/updated in the list
            addressIdToUse = response.addresses[response.addresses.length - 1]._id;
          }
          // console.log(`✅ Address ${isTemporary ? 'created temporarily' : 'saved/updated'} with ID:`, addressIdToUse);
        } else {
          throw new Error("API failed to return address ID.");
        }
      } catch (addressError) {
        // console.error('Failed to process address:', addressError);
        error('Failed to process address. Please try again.');
        setIsProcessing(false);
        return;
      }

      // Validate that we have an address ID
      // Process Billing Address if different
      let billingAddressIdToUse = null;
      if (!formData.sameAsShipping) {
        const billingAddressData = {
          label: formData.billingAddressLabel,
          fullName: `${formData.billingFirstName} ${formData.billingLastName}`.trim(),
          email: formData.billingEmail,
          phone: formData.billingPhone,
          address: formData.billingAddress,
          city: formData.billingCity,
          district: formData.billingDistrict,
          state: formData.billingState,
          pincode: formData.billingPincode,
          isDefault: false,
          isDefaultBilling: formData.saveBillingAddress, // ✅ Mark as default billing if saving
          isTemporary: !formData.saveBillingAddress,
        };

        // If 'Save Billing Address' is checked, enforce label 'billing' for clarity if not set
        if (formData.saveBillingAddress && billingAddressData.label !== 'billing') {
          billingAddressData.label = 'billing';
        }

        // If there's an existing billing address and we're saving, update it instead of creating new
        if (selectedBillingAddressId && formData.saveBillingAddress) {
          billingAddressData._id = selectedBillingAddressId;
        }

        try {
          // Always save/create billing address reference (temp or perm)
          const response = await saveAddress(billingAddressData);
          if (response.addresses && response.addresses.length > 0) {
            const processedAddress = response.addresses.find(a =>
              a.pincode === formData.billingPincode &&
              a.address === formData.billingAddress &&
              a.phone === formData.billingPhone
            );
            billingAddressIdToUse = processedAddress ? processedAddress._id : response.addresses[response.addresses.length - 1]._id;

            // Update selected billing address ID if we saved it permanently
            if (formData.saveBillingAddress) {
              setSelectedBillingAddressId(billingAddressIdToUse);
            }
          }
        } catch (billingErr) {
          // console.error(billingErr);
          error('Failed to process billing address.');
          setIsProcessing(false);
          return;
        }
      }

      const orderData = {
        items: items,
        orderType: isBusinessOrder ? 'business_bulk' : 'retail', // ✅ Explicitly set order type
        shippingInfo: {
          addressId: addressIdToUse,
          email: formData.email,
        },
        billingInfo: !formData.sameAsShipping && billingAddressIdToUse ? {
          addressId: billingAddressIdToUse,
          email: formData.billingEmail
        } : null,
        paymentMethod: formData.paymentMethod,
        orderSummary: {
          subtotal: subtotal,
          shipping: handlingCharge, // This is the handling charge
          delivery: shippingCost,   // This is the new distance/weight based shipping
          tax: tax,
          roundOff: finalRoundOff,
          total: finalRoundedTotal,
        },
      };

      if (formData.paymentMethod === 'online') {
        await handleRazorpayPayment(orderData, finalRoundedTotal); // Pass new total
        return;
      }

      const response = await createOrder(orderData);

      if (response.success) {
        setIsProcessing(false);
        onOrderComplete();
        success(`Order placed successfully! Your order ID is: ${response.orderId}. You will receive a confirmation email shortly.`);
      } else {
        throw new Error(response.message || 'Failed to place order');
      }
    } catch (err) {
      // console.error('Order creation error:', error);
      setIsProcessing(false);
      error(`Error placing order: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="relative flex items-center justify-between h-14 sm:h-16 gap-2">
            <button
              onClick={onBack}
              className="flex items-center justify-center sm:justify-start text-gray-600 hover:text-gray-900 transition-all duration-500 text-xs sm:text-base hover:scale-105 group bg-white/50 backdrop-blur-sm rounded-xl px-2 py-1.5 sm:px-4 sm:py-2 hover:bg-white/80 hover:shadow-lg border border-gray-200/50 hover:border-gray-300 min-w-[32px] sm:min-w-fit"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2 group-hover:-translate-x-1 group-hover:scale-110 transition-all duration-300" />
              <span className="hidden sm:inline font-medium">Back to Cart</span>
            </button>
            <h1 className="absolute left-1/2 -translate-x-1/2 text-sm sm:text-lg font-bold text-gray-900 text-center truncate px-1 max-w-[50%] xs:max-w-[70%]">Secure Checkout</h1>
            <div className="w-8 sm:w-24"></div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-8 max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">

        {/* Order Form (Left Column on Desktop, Top on Mobile) */}
        {/* Order Form (Left Column on Desktop, Top on Mobile) */}
        <motion.div
          className="lg:order-1 order-2 bg-white rounded-xl sm:rounded-2xl shadow-lg p-3 sm:p-6 border border-gray-100"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-6">

            {/* Business Order / GST Toggle - Visible ONLY for Bulk Orders */}
            {(hasBulkItems || hasHighQuantity) && (
              <div className="bg-primary-50/50 p-3 rounded-lg border border-primary-100 flex items-center transition-opacity duration-300">
                <input
                  type="checkbox"
                  id="businessOrderToggle"
                  checked={isBusinessOrder}
                  onChange={(e) => setIsBusinessOrder(e.target.checked)}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded cursor-pointer"
                />
                <label
                  htmlFor="businessOrderToggle"
                  className="ml-2 block text-sm font-medium text-gray-900 cursor-pointer select-none"
                >
                  I need a GST Invoice / Business Order
                </label>
              </div>
            )}

            {/* ✅ Company Details (Bulk Order Only) */}
            {isBusinessOrder && (
              <div className="p-4 sm:p-5 bg-primary-50 rounded-xl border border-primary-200 order-0 animate-fade-in-down">
                <div className="flex items-center justify-between mb-4 border-b border-primary-100 pb-3">
                  <h3 className="text-lg font-bold text-primary-900 flex items-center">
                    <Briefcase className="w-5 h-5 mr-2 text-primary-600" />
                    Company Details (Bulk Order)
                  </h3>
                  <span className="text-xs bg-primary-200 text-primary-800 px-2 py-1 rounded-md font-medium">Required</span>
                </div>

                {(hasBulkItems || hasHighQuantity) && (
                  <p className="text-sm text-primary-700 mb-4">
                    Since you are placing a bulk order (quantity &gt; 20), we require your company details for tax and invoicing purposes.
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-primary-900 uppercase mb-1">Company Name *</label>
                    <input
                      type="text"
                      name="companyName"
                      placeholder="e.g. Acme Industries Ltd."
                      value={formData.companyName}
                      onChange={handleInputChange}
                      required={isBusinessOrder}
                      className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.companyName ? 'border-red-500 focus:ring-red-500' : 'border-primary-200 focus:ring-primary-500'}`}
                    />
                    {formErrors.companyName && <p className="text-xs text-red-600 mt-1">{formErrors.companyName}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary-900 uppercase mb-1">GST Number *</label>
                    <input
                      type="text"
                      name="companyGst"
                      placeholder="e.g. 29ABCDE1234F1Z5"
                      value={formData.companyGst}
                      onChange={handleInputChange}
                      required={isBusinessOrder}
                      className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.companyGst ? 'border-red-500 focus:ring-red-500' : 'border-primary-200 focus:ring-primary-500'}`}
                    />
                    {formErrors.companyGst && <p className="text-xs text-red-600 mt-1">{formErrors.companyGst}</p>}
                  </div>
                </div>
              </div>
            )}


            {/* Saved Addresses Section - Only show if authenticated and has shipping addresses */}
            {isAuthenticated() && shippingAddresses.length > 0 && (
              <div className="order-2">
                <div className="flex items-center justify-between mb-4 border-b pb-3">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                    {isBusinessOrder ? 'Company Address' : 'Shipping Address'}
                  </h3>
                  {!showAddressForm && (
                    <button
                      type="button"
                      onClick={handleAddNewAddress}
                      className="flex items-center text-primary-600 hover:text-blue-700 text-sm font-medium transition-colors duration-300"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add New
                    </button>
                  )}
                </div>

                {isLoadingAddresses ? (
                  <div className="text-center py-4 text-sm text-gray-500">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600 mx-auto mb-2"></div>
                    Loading addresses...
                  </div>
                ) : (
                  !showAddressForm && (
                    <div className="space-y-3 mb-6">
                      {shippingAddresses.filter(addr => {
                        if (isBusinessOrder) {
                          // For business orders, strict check: MUST have companyName AND gstNumber saved
                          return (addr.companyName && addr.gstNumber);
                        }
                        return true;
                      }).map((addr) => (
                        <div
                          key={addr._id}
                          className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-300 ${selectedAddressId === addr._id
                            ? 'border-primary-600 bg-primary-50/70 shadow-md'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                            }`}
                          onClick={() => handleAddressSelect(addr._id)}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-gray-900 mb-1">
                                {addr.label === 'home' ? <Home className="w-4 h-4 text-primary-600" /> : <Briefcase className="w-4 h-4 text-primary-600" />}
                                <span>{addr.fullName}</span>
                                {addr.isDefault && (
                                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                                    Default
                                  </span>
                                )}
                                <span className="hidden sm:inline text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded capitalize">
                                  {addr.label}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-gray-600 break-words">{addr.address}, {addr.city}, {addr.district}</p>
                              <p className="text-xs sm:text-sm text-gray-600">
                                {addr.state} - <span className="font-bold">{addr.pincode}</span> | <span className="font-medium">{addr.phone}</span>
                              </p>
                            </div>
                            <div className="flex-shrink-0 flex gap-2 ml-2 mt-1">
                              {selectedAddressId === addr._id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditAddress(addr._id);
                                    }}
                                    className="p-1 text-primary-600 hover:bg-primary-100 rounded-lg transition-colors"
                                    title="Edit address"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteAddress(addr._id);
                                    }}
                                    className="p-1 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                                    title="Delete address"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}

            {/* Shipping Information Form - Show only when showAddressForm is true */}
            {(showAddressForm || !isAuthenticated()) && (
              <div className='p-4 sm:p-5 bg-gray-50 rounded-xl border border-gray-200 order-2'>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <Truck className="w-5 h-5 mr-2 text-primary-600" />
                    {isBusinessOrder ? 'Enter Company Address Details' : 'Enter Shipping Details'}
                  </h3>
                  {isAuthenticated() && savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="text-gray-600 hover:text-red-700 text-sm font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {/* ✅ Business / Bulk Order Toggle */}


                {/* Conditional Form Rendering: Business vs Retail */}
                {isBusinessOrder ? (
                  <div className="mt-4 animate-fade-in-down">
                    <div className="mb-4 p-4 bg-primary-50 rounded-lg border border-primary-200">
                      <h4 className="text-sm font-bold text-primary-900 mb-3 flex items-center uppercase tracking-wide">
                        <Briefcase className="w-4 h-4 mr-2" />
                        Company Details (Required for Bulk Orders)
                      </h4>
                      <CompanyDetailsForm
                        formData={formData}
                        handleInputChange={handleInputChange}
                        formErrors={formErrors}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Retail: Personal Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <input
                          type="text"
                          name="firstName"
                          placeholder="First Name *"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.firstName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.firstName && <p className="text-xs text-red-600 mt-1">{formErrors.firstName}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="lastName"
                          placeholder="Last Name *"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.lastName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.lastName && <p className="text-xs text-red-600 mt-1">{formErrors.lastName}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <input
                          type="email"
                          name="email"
                          placeholder="Email Address *"
                          value={formData.email}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.email ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.email && <p className="text-xs text-red-600 mt-1">{formErrors.email}</p>}
                      </div>
                      <div>
                        <input
                          type="tel"
                          name="phone"
                          placeholder="Phone Number (10 digits) *"
                          value={formData.phone}
                          onChange={handleInputChange}
                          required
                          maxLength={10}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.phone ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.phone && <p className="text-xs text-red-600 mt-1">{formErrors.phone}</p>}
                      </div>
                    </div>

                    {/* Retail: Address Details */}
                    <div className="mt-4">
                      <input
                        type="text"
                        name="address"
                        placeholder="Street Address / House No. *"
                        value={formData.address}
                        onChange={handleInputChange}
                        required
                        className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.address ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                      />
                      {formErrors.address && <p className="text-xs text-red-600 mt-1">{formErrors.address}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <input
                          type="text"
                          name="city"
                          placeholder="City / Town *"
                          value={formData.city}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.city ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.city && <p className="text-xs text-red-600 mt-1">{formErrors.city}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="district"
                          placeholder="District *"
                          value={formData.district}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.district ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.district && <p className="text-xs text-red-600 mt-1">{formErrors.district}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <select
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent bg-white ${formErrors.state ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        >
                          <option value="">Select State *</option>
                          {indianStates.map((state) => (
                            <option key={state} value={state} disabled={state !== "Tamil Nadu"}>
                              {state}
                            </option>
                          ))}
                        </select>
                        {formErrors.state && <p className="text-xs text-red-600 mt-1">{formErrors.state}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="pincode"
                          placeholder="PIN Code *"
                          value={formData.pincode}
                          onChange={handleInputChange}
                          required
                          maxLength={6}
                          inputMode="numeric"
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.pincode ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.pincode && <p className="text-xs text-red-600 mt-1">{formErrors.pincode}</p>}
                      </div>
                    </div>
                  </>
                )}

                {/* Save Address Options */}
                {isAuthenticated() && (
                  <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200">
                    <label className="flex items-center mb-3">
                      <input
                        type="checkbox"
                        name="saveAddress"
                        checked={formData.saveAddress}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                      />
                      <span className="ml-2 text-sm font-medium text-gray-900">
                        Save this address for future orders
                      </span>
                    </label>

                    {formData.saveAddress && (
                      <div className="ml-6 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Address Label
                          </label>
                          {isBusinessOrder ? (
                            <div className="flex items-center text-sm text-gray-700 bg-gray-50 p-2 rounded border border-gray-200">
                              <Briefcase className="w-4 h-4 mr-2 text-primary-600" />
                              <span className="font-medium">Category: Company Address</span>
                            </div>
                          ) : (
                            <div className='flex gap-4'>
                              <label className="flex items-center text-sm text-gray-700 cursor-pointer">
                                <input type="radio" name="addressLabel" value="home" checked={formData.addressLabel === 'home'} onChange={handleInputChange} className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500" />
                                <span className="ml-2 flex items-center"><Home className="w-4 h-4 mr-1" /> Home</span>
                              </label>
                              <label className="flex items-center text-sm text-gray-700 cursor-pointer">
                                <input type="radio" name="addressLabel" value="work" checked={formData.addressLabel === 'work' || formData.addressLabel === 'company'} onChange={handleInputChange} className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500" />
                                <span className="ml-2 flex items-center"><Briefcase className="w-4 h-4 mr-1" /> Work/Other</span>
                              </label>
                            </div>
                          )}
                        </div>

                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            name="setAsDefault"
                            checked={formData.setAsDefault}
                            onChange={handleInputChange}
                            className="w-4 h-4 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">
                            Set as default address
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Billing Address Section - HIDDEN FOR BUSINESS ORDERS */}
            {!isBusinessOrder && (
              <div className="p-4 sm:p-5 bg-gray-50 rounded-xl border border-gray-200 order-1">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="sameAsShipping"
                    checked={formData.sameAsShipping}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="text-gray-900 font-medium">Billing address is same as shipping address</span>
                </label>

                {!formData.sameAsShipping && (
                  <div className="mt-6 pt-6 border-t border-gray-200 animate-fade-in-down">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
                      <Briefcase className="w-5 h-5 mr-2 text-primary-600" />
                      Billing Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <input
                          type="text"
                          name="billingFirstName"
                          placeholder="First Name *"
                          value={formData.billingFirstName}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingFirstName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingFirstName && <p className="text-xs text-red-600 mt-1">{formErrors.billingFirstName}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="billingLastName"
                          placeholder="Last Name *"
                          value={formData.billingLastName}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingLastName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingLastName && <p className="text-xs text-red-600 mt-1">{formErrors.billingLastName}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <input
                          type="email"
                          name="billingEmail"
                          placeholder="Email Address *"
                          value={formData.billingEmail}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingEmail ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingEmail && <p className="text-xs text-red-600 mt-1">{formErrors.billingEmail}</p>}
                      </div>
                      <div>
                        <input
                          type="tel"
                          name="billingPhone"
                          placeholder="Phone Number *"
                          value={formData.billingPhone}
                          onChange={handleInputChange}
                          maxLength={10}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingPhone ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingPhone && <p className="text-xs text-red-600 mt-1">{formErrors.billingPhone}</p>}
                      </div>
                    </div>

                    <div className="mt-4">
                      <input
                        type="text"
                        name="billingAddress"
                        placeholder="Street Address *"
                        value={formData.billingAddress}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingAddress ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                      />
                      {formErrors.billingAddress && <p className="text-xs text-red-600 mt-1">{formErrors.billingAddress}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <input
                          type="text"
                          name="billingCity"
                          placeholder="City *"
                          value={formData.billingCity}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingCity ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingCity && <p className="text-xs text-red-600 mt-1">{formErrors.billingCity}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="billingDistrict"
                          placeholder="District *"
                          value={formData.billingDistrict}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingDistrict ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingDistrict && <p className="text-xs text-red-600 mt-1">{formErrors.billingDistrict}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <select
                          name="billingState"
                          value={formData.billingState}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent bg-white ${formErrors.billingState ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        >
                          <option value="">Select State *</option>
                          {indianStates.map((state) => (
                            <option key={state} value={state}>{state}</option>
                          ))}
                        </select>
                        {formErrors.billingState && <p className="text-xs text-red-600 mt-1">{formErrors.billingState}</p>}
                      </div>
                      <div>
                        <input
                          type="text"
                          name="billingPincode"
                          placeholder="PIN Code *"
                          value={formData.billingPincode}
                          onChange={handleInputChange}
                          maxLength={6}
                          className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:border-transparent ${formErrors.billingPincode ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500'}`}
                        />
                        {formErrors.billingPincode && <p className="text-xs text-red-600 mt-1">{formErrors.billingPincode}</p>}
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="saveBillingAddress"
                          checked={formData.saveBillingAddress}
                          onChange={handleInputChange}
                          className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm text-gray-700">Save this billing address for future use</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Payment Method */}
            <div className='p-4 sm:p-6 bg-white rounded-2xl shadow-lg border border-gray-100 order-3'>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <CreditCard className="w-5 h-5 mr-2 text-primary-600" />
                Payment Method
              </h3>
              <div className="space-y-4">
                <label className={`relative flex items-center p-4 sm:p-6 border-2 rounded-2xl transition-all duration-300 ${!canPayOnline ? 'opacity-60 cursor-not-allowed border-gray-100 bg-gray-50' : formData.paymentMethod === 'online' ? 'border-primary-600 bg-primary-50 cursor-pointer hover:scale-[1.01] hover:shadow-md' : 'border-gray-200 cursor-pointer hover:scale-[1.01] hover:shadow-md'} group`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    checked={formData.paymentMethod === 'online'}
                    onChange={handleInputChange}
                    disabled={!canPayOnline}
                    className="mr-4 w-5 h-5 text-primary-600 disabled:text-gray-400"
                  />
                  <div className="flex items-center flex-1">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center mr-4 transition-all duration-300 ${!canPayOnline ? 'bg-gray-200 grayscale' : 'bg-gradient-to-r from-blue-100 to-indigo-100 group-hover:scale-110'}`}>
                      <span className="text-xl sm:text-2xl">💳</span>
                    </div>
                    <div className="flex-1">
                      <span className={`font-bold text-base sm:text-lg block ${!canPayOnline ? 'text-gray-500' : ''}`}>Online Payment</span>
                      <span className="text-xs text-gray-500">Pay via UPI, Cards, Netbanking (Razorpay)</span>
                      {!canPayOnline && (
                        <p className="text-xs text-red-500 mt-1 font-medium">We're not providing this payment method at this moment</p>
                      )}
                    </div>
                  </div>
                </label>

                <label className={`relative flex items-center p-4 sm:p-6 border-2 rounded-2xl transition-all duration-300 ${!canPayCOD ? 'opacity-60 cursor-not-allowed border-gray-100 bg-gray-50' : formData.paymentMethod === 'cod' ? 'border-primary-600 bg-primary-50 cursor-pointer hover:scale-[1.01] hover:shadow-md' : 'border-gray-200 cursor-pointer hover:scale-[1.01] hover:shadow-md'} group`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={formData.paymentMethod === 'cod'}
                    onChange={handleInputChange}
                    disabled={!canPayCOD}
                    className="mr-4 w-5 h-5 text-primary-600 disabled:text-gray-400"
                  />
                  <div className="flex items-center flex-1">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center mr-4 transition-all duration-300 ${!canPayCOD ? 'bg-gray-200 grayscale' : 'bg-gradient-to-r from-green-100 to-emerald-100 group-hover:scale-110'}`}>
                      <span className="text-xl sm:text-2xl">💰</span>
                    </div>
                    <div className="flex-1">
                      <span className={`font-bold text-base sm:text-lg block ${!canPayCOD ? 'text-gray-500' : ''}`}>Cash on Delivery</span>
                      <span className="text-xs text-gray-500">Pay when you receive the items</span>
                      {!canPayCOD && (
                        <p className="text-xs text-red-500 mt-1 font-medium">We're not providing this payment method at this moment</p>
                      )}
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={isProcessing || (isAuthenticated() && !showAddressForm && !selectedAddressId)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              className="w-full order-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white py-4 px-6 rounded-2xl hover:from-primary-700 hover:to-primary-800 transition-all duration-500 font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-lg shadow-lg hover:shadow-2xl group relative overflow-hidden"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  <span className="relative z-10">Processing Order...</span>
                </>
              ) : (
                <>
                  <Shield className="w-5 h-5 mr-3 relative z-10 group-hover:animate-bounce" />
                  <span className="relative z-10">Place Order - ₹{finalRoundedTotal.toLocaleString()}</span>
                  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                </>
              )}
            </motion.button>
          </form>
        </motion.div>

        {/* Order Summary (Right Column on Desktop, Bottom on Mobile) */}
        {/* Order Summary (Right Column on Desktop, Bottom on Mobile) */}
        <motion.div
          className="lg:order-2 order-1 bg-white rounded-2xl shadow-xl p-4 sm:p-6 h-fit lg:sticky lg:top-8 border border-gray-100"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 border-b pb-3">Order Summary</h3>

          {/* Items List - responsive horizontal scroll */}
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 mb-2">Items ({items.length}):</p>
            <motion.div
              className="flex flex-col gap-3 pb-2 px-1 max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ staggerChildren: 0.1 }}
            >
              {items.map((item, index) => {
                const { price, oldPrice, discountPercent } = getProductDisplayData(item);
                return (
                  <motion.div
                    key={index}
                    className="flex gap-3 items-start p-2 bg-gray-50 rounded-lg border border-gray-100"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="relative flex-shrink-0 w-16 h-16">
                      <img
                        src={item['image-url']}
                        alt={item['product-title']}
                        className="w-full h-full object-cover rounded-md"
                        onError={(e) => {
                          e.target.src = 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=100';
                        }}
                      />
                      <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate" title={item['product-title']}>
                        {item['product-title']}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-bold text-gray-900">₹{price.toLocaleString()}</span>
                        {oldPrice > price && (
                          <span className="text-xs text-gray-400 line-through">₹{oldPrice.toLocaleString()}</span>
                        )}
                      </div>
                      {discountPercent > 0 && (
                        <div className="flex flex-col gap-1 mt-1">
                          <span className="text-[10px] text-green-600 font-bold uppercase">{discountPercent}% OFF</span>
                          {item['bulk-discount-applied'] && (
                            <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-bold uppercase bg-indigo-50 px-1 py-0.5 rounded w-fit border border-indigo-100">
                              <Zap size={10} className="fill-current" /> Bulk Applied
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>


          <div className="space-y-3 border-t pt-4">
            <div className="flex justify-between text-sm sm:text-base text-gray-600">
              <span>Subtotal ({items.reduce((sum, item) => sum + item.quantity, 0)} items)</span>
              <span>₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm sm:text-base text-gray-600">
              <span>Handling Charge</span>
              <span className={handlingCharge === 0 ? 'text-green-600 font-medium' : ''}>
                ₹{handlingCharge}
              </span>
            </div>
            <div className="flex justify-between text-sm sm:text-base text-gray-600">
              <span>Shipping Charge</span>
              <span>
                {isCalculatingShipping ? (
                  <span className="animate-pulse">Calculating...</span>
                ) : (
                  formData.pincode && formData.pincode.length === 6 && shippingCost === 0 ?
                    <span className="text-red-500 text-xs">Enter valid address or check pincode</span> :
                    `₹${shippingCost}`
                )}
              </span>
            </div>
            <div className="flex justify-between text-sm sm:text-base text-gray-600">
              <span>Tax</span>
              <span>₹{tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            {finalRoundOff !== 0 && (
              <div className="flex justify-between text-sm sm:text-base text-gray-600">
                <span>Round Off</span>
                <span>₹{finalRoundOff.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg sm:text-xl text-gray-900 border-t pt-3">
              <span>Grand Total</span>
              <span>₹{finalRoundedTotal.toLocaleString()}</span>
            </div>
          </div>

          {shippingCost === 0 && (
            <div className="mt-4 p-3 bg-green-50 rounded-xl border border-green-200">
              <p className="text-sm text-green-800 font-medium flex items-center">
                <Truck className='w-4 h-4 mr-2' /> You've qualified for free shipping!
              </p>
            </div>
          )}
        </motion.div>
      </div >
    </div >
  );
};

export default CheckoutPage;