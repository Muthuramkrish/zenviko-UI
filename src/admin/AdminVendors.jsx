import React, { useEffect, useState } from "react";
import {
  Building2,
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  Filter,
} from "lucide-react";

import {
  getVendors,
  createVendor,
  updateVendor,
  deleteVendor,
} from "../api/vendor";
import { getAllProducts } from "../api/admin";

import Pagination from "./Pagination";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { exportToCSV as downloadCSV } from "../utils/export";
import { sendOTP, verifyOTP, resendOTP } from "../api/otp";
import OTPModal from "../components/OTPModal";
import { fuzzyMatch } from "../utils/fuzzySearch";
import { Mail as MailIcon, ShieldCheck } from "lucide-react";

const AdminVendors = () => {
  const { currentUser } = useAuth();
  const { error: toastError, success, info } = useToast();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const [showUpsertModal, setShowUpsertModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState(null);

  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getVendors();
      setVendors(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load vendors");
      toastError(err.message || "Failed to load vendors");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVendor = async (formData) => {
    try {
      if (editingVendor) {
        await updateVendor(editingVendor._id, formData);
        success("Vendor updated successfully");
      } else {
        await createVendor(formData);
        success("Vendor created successfully");
      }
      setShowUpsertModal(false);
      fetchVendors();
    } catch (err) {
      toastError(err.message || "Failed to save vendor");
    }
  };

  const handleDeleteVendor = async () => {
    if (!vendorToDelete) return;
    try {
      await deleteVendor(vendorToDelete._id);
      success("Vendor deleted successfully");
      setShowDeleteModal(false);
      setVendorToDelete(null);
      fetchVendors();
    } catch (err) {
      toastError(err.message || "Failed to delete vendor");
    }
  };

  const filteredVendors = vendors.filter((vendor) => {
    const matchesSearch =
      vendor.name?.toLowerCase().includes(search.toLowerCase()) ||
      vendor.email?.toLowerCase().includes(search.toLowerCase()) ||
      vendor.contactPerson?.name?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || vendor.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredVendors.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedVendors = filteredVendors.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const exportToCSV = () => {
    try {
      setIsExporting(true);
      if (vendors.length === 0) {
        toastError("No vendors to export");
        return;
      }

      const dataToExport = vendors.map((v) => ({
        Name: v.name,
        Email: v.email,
        Phone: v.phone || "",
        ContactPerson: v.contactPerson?.name || "",
        Address: `${v.address?.city || ""}, ${v.address?.country || ""}`,
        Created: new Date(v.createdAt).toLocaleDateString(),
        Latitude: v.address?.latitude || "",
        Longitude: v.address?.longitude || "",
      }));
      const filename = `vendors_export_${new Date().toISOString().split("T")[0]}.csv`;
      const columns = {
        Name: "Vendor Name",
        Email: "Email",
        Phone: "Phone",
        ContactPerson: "Contact Person",
        Address: "Location",
        Created: "Joined Date",
        Latitude: "Latitude",
        Longitude: "Longitude",
      };

      downloadCSV(dataToExport, filename, columns);
      success("Vendors exported successfully");
    } catch (err) {
      toastError("Failed to export vendors");
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
          <p className="text-primary-600 text-lg font-medium">
            Loading vendors...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-gray-900 font-sans">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 flex items-center gap-2">
              <div className="p-2 bg-white rounded-2xl shadow-sm border border-gray-200">
                <Building2 className="w-6 h-6 text-primary-600" />
              </div>
              Vendor Management
            </h1>
            <p className="text-gray-500 mt-2">
              Manage your suppliers and vendor partnerships.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchVendors}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-gray-700 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95"
            >
              <RefreshCw size={18} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={exportToCSV}
              disabled={isExporting || vendors.length === 0}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-gray-700 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              <Download
                size={18}
                className={isExporting ? "animate-bounce" : ""}
              />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => {
                setEditingVendor(null);
                setShowUpsertModal(true);
              }}
              className="flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-900 text-white text-sm font-bold rounded-xl shadow-lg shadow-primary-500/30 hover:bg-primary-800 transition-all active:scale-95"
            >
              <PlusCircle size={18} />
              <span>Add Vendor</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                placeholder="Search vendors..."
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          {/* Status Filter Removed as per request to simplify form/view? 
                            The user asked to remove fields from the FORM. 
                            I will keep the filter for now as it helps manage the list, unless "all are about company" implies simpler view too.
                            Actually, if I remove 'status' from the form, I can't set it. 
                            But the verified status or active status might still be backend default. 
                            I'll leave the filter for now, but if the user insists on "only" these fields, 
                            I'll hide it. For now, I'll assume they meant the input form.
                        */}
        </div>

        {/* Vendors List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 font-bold uppercase text-xs tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">Vendor Name</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedVendors.map((vendor) => (
                  <tr
                    key={vendor._id}
                    onClick={() => {
                      setEditingVendor(vendor);
                      setShowUpsertModal(true);
                    }}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div>
                          <div className="font-bold text-gray-900">
                            {vendor.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {vendor.contactPerson?.name || "No Contact Person"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Mail size={14} /> {vendor.email}
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Phone size={14} /> {vendor.phone}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-gray-600">
                        <div className="flex items-center gap-2">
                          <MapPin size={14} />
                          {vendor.address?.city}, {vendor.address?.country}
                        </div>
                        <div className="text-xs pl-6">
                          {vendor.address?.zip}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                          vendor.status === "active"
                            ? "bg-green-100 text-green-700"
                            : vendor.status === "inactive"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {vendor.status === "inactive"
                          ? "In Active"
                          : vendor.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {paginatedVendors.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                          <Search size={30} className="text-gray-400" />
                        </div>
                        <p className="text-lg font-medium">No vendors found</p>
                        <p className="text-sm">
                          Try adjusting your search or filters
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="border-t border-gray-200 p-4 flex justify-center">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>

      {/* Upsert Modal */}
      {showUpsertModal && (
        <VendorUpsertModal
          vendor={editingVendor}
          onClose={() => setShowUpsertModal(false)}
          onSave={handleSaveVendor}
          sendOTP={sendOTP}
          verifyOTP={verifyOTP}
          resendOTP={resendOTP}
        />
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteConfirmationModal
          vendorName={vendorToDelete?.name}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteVendor}
        />
      )}
    </div>
  );
};

// Sub-components for Modals (Internal to stay single-file for simplicity or could be separated)
const VendorUpsertModal = ({
  vendor,
  onClose,
  onSave,
  sendOTP,
  verifyOTP,
  resendOTP,
}) => {
  const { error: toastError } = useToast();
  // Removed step state, show form directly
  // const [step, setStep] = useState(vendor ? 1 : 0); // 0: Verify Email, 1: Details
  // const [isVerifying, setIsVerifying] = useState(false);
  // const [emailToSend, setEmailToSend] = useState("");
  // const [password, setPassword] = useState("");
  // const [confirmPassword, setConfirmPassword] = useState("");
  // const [showOTPModal, setShowOTPModal] = useState(false);

  // If implementing password creation, add password field to form data directly
  const [password, setPassword] = useState("");

  const [formData, setFormData] = useState({
    name: "", // Company Name
    status: "active",
    contactPerson: {
      name: "", // Person Name (Contact)
    },
    email: "",
    password: "",
    phone: "", // Number
    // Removed unused fields
    address: {
      street: "",
      city: "",
      state: "",
      zip: "", // Pincode
      country: "",
      latitude: "",
      longitude: "",
    },
    products: [],
  });

  const [allSystemProducts, setAllSystemProducts] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const fetchSystemProducts = async () => {
      try {
        const res = await getAllProducts();
        // getAllProducts returns { data: [...] } or array based on implementation.
        // In admin.js: return await adminApiCall(`${API_BASE_URL}/api/product?all=true`);
        // Usually returns JSON response. check AdminProducts: const response = await getAllProducts(); const filteredProducts = (response.data || [])...
        if (res && res.data) {
          setAllSystemProducts(res.data);
        } else if (Array.isArray(res)) {
          setAllSystemProducts(res);
        }
      } catch (err) {
        console.error("Failed to load system products", err);
      }
    };
    fetchSystemProducts();
  }, []);

  useEffect(() => {
    if (vendor) {
      setFormData({
        name: vendor.name || "",
        status: vendor.status || "active",
        contactPerson: {
          name: vendor.contactPerson?.name || "",
        },
        email: vendor.email || "",
        phone: vendor.phone || "",
        address: {
          street: vendor.address?.street || "",
          city: vendor.address?.city || "",
          state: vendor.address?.state || "",
          zip: vendor.address?.zip || "",
          country: vendor.address?.country || "",
          latitude: vendor.address?.latitude || "",
          longitude: vendor.address?.longitude || "",
        },
        products: vendor.products || [],
      });
    }
  }, [vendor]);

  // Auto-fill city and district from PIN code
  useEffect(() => {
    let timeoutId;
    const pincode = formData.address.zip;

    if (pincode && pincode.length === 6) {
      timeoutId = setTimeout(async () => {
        try {
          const res = await fetch(
            `https://api.postalpincode.in/pincode/${pincode}`,
          );
          const data = await res.json();
          const info = Array.isArray(data) ? data[0] : null;

          if (
            info &&
            info.Status === "Success" &&
            Array.isArray(info.PostOffice) &&
            info.PostOffice.length > 0
          ) {
            const offices = info.PostOffice;
            const mainSO =
              offices.find(
                (o) =>
                  o.BranchType === "Sub Office" &&
                  o.DeliveryStatus === "Delivery",
              ) ||
              offices.find((o) => o.BranchType === "Sub Office") ||
              offices[0];

            const detectedCity =
              (mainSO && (mainSO.Block || mainSO.Name || mainSO.District)) ||
              "";
            const detectedState = (mainSO && mainSO.State) || "";
            const detectedCountry = "India"; // API is for India

            setFormData((prev) => ({
              ...prev,
              address: {
                ...prev.address,
                city: detectedCity || prev.address.city,
                state: detectedState || prev.address.state,
                country: detectedCountry || prev.address.country,
                // Optionally auto-fill lat/long if available or use a geocoding service later.
                // The postal API doesn't provide lat/long unfortunately.
              },
            }));
          } else {
            // Could not resolve details
          }
        } catch (err) {
          console.error("Failed to lookup PIN code", err);
        }
      }, 500); // 500ms debounce
    }
    return () => clearTimeout(timeoutId);
  }, [formData.address.zip]);

  const handleChange = (e, section = null) => {
    const { name, value } = e.target;
    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: value,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Removed verification logic
  // const handleStartVerification = async (e) => { ... }
  // const handleVerifyCode = async (otp) => { ... }

  const handleSubmit = (e) => {
    e.preventDefault();
    // Include password in formData if it's set (for new vendors)
    if (password) {
      formData.password = password;
    }
    onSave(formData);
  };

  // Removed Step 0 UI
  // if (step === 0) { ... }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">
              {vendor ? "Edit Vendor" : "Vendor Details"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XCircle size={24} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider border-b pb-2">
              Basic Info
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name *
                </label>
                <input
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">In Active</option>
                  <option value="left">Left</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contact Person Name *
                </label>
                <input
                  required
                  name="name"
                  value={formData.contactPerson.name}
                  onChange={(e) => handleChange(e, "contactPerson")}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number *
                </label>
                <input
                  required
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
            {/* Removed Description, Status, etc. */}
          </div>

          {/* Removed Professional Details Section */}

          {/* Address - Simplified Layout */}

          {/* Address */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider border-b pb-2">
              Address
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address *
                  </label>
                  <input
                    required
                    name="street"
                    value={formData.address.street}
                    onChange={(e) => handleChange(e, "address")}
                    placeholder="Door/Street"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none mb-2"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      name="city"
                      value={formData.address.city}
                      onChange={(e) => handleChange(e, "address")}
                      placeholder="City"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                    <input
                      required
                      name="state"
                      value={formData.address.state}
                      onChange={(e) => handleChange(e, "address")}
                      placeholder="State"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                    <input
                      required
                      name="country"
                      value={formData.address.country}
                      onChange={(e) => handleChange(e, "address")}
                      placeholder="Country"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                    <input
                      name="zip"
                      value={formData.address.zip}
                      onChange={(e) => handleChange(e, "address")}
                      placeholder="Pincode"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Latitude
                      </label>
                      <input
                        name="latitude"
                        value={formData.address.latitude}
                        onChange={(e) => handleChange(e, "address")}
                        placeholder="e.g. 12.9716"
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Longitude
                      </label>
                      <input
                        name="longitude"
                        value={formData.address.longitude}
                        onChange={(e) => handleChange(e, "address")}
                        placeholder="e.g. 77.5946"
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Person Section Removed, folded into Basic Info */}

          {/* Available Products */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider border-b pb-2">
              Available Products
            </h3>

            {/* Product Search Bar */}
            <div className="relative">
              <div className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500">
                <Search size={18} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="Search and add products..."
                  className="flex-1 outline-none text-sm"
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() =>
                    setTimeout(() => setShowSuggestions(false), 200)
                  }
                />
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && productSearch.trim() && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {allSystemProducts
                    .filter(
                      (p) =>
                        fuzzyMatch(
                          productSearch,
                          p.characteristics?.title || "",
                        ) ||
                        fuzzyMatch(
                          productSearch,
                          p.identifiers?.mpn || "",
                          0.8,
                        ), // stricter for MPN
                    )
                    .slice(0, 10) // Limit to 10 suggestions
                    .map((product) => (
                      <button
                        key={product._id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault(); // Prevent blur ensures click registers
                          setFormData((prev) => ({
                            ...prev,
                            products: [
                              ...prev.products,
                              {
                                productId: product.identifiers?.productid,
                                name:
                                  product.characteristics?.title ||
                                  "Unknown Product",
                                quantity: 10, // Minimum 10
                              },
                            ],
                          }));
                          setProductSearch("");
                          setShowSuggestions(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 border-b border-gray-50 last:border-0"
                      >
                        {product.characteristics?.images?.primary?.[0] && (
                          <img
                            src={product.characteristics.images.primary[0]}
                            alt=""
                            className="w-8 h-8 object-cover rounded"
                          />
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {product.characteristics?.title}
                          </div>
                          <div className="text-xs text-gray-500">
                            {product.identifiers?.mpn || "N/A"}
                          </div>
                        </div>
                      </button>
                    ))}
                  {allSystemProducts.filter((p) =>
                    (p.characteristics?.title || "")
                      .toLowerCase()
                      .includes(productSearch.toLowerCase()),
                  ).length === 0 && (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center">
                      No products found.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Product List */}
            {formData.products.map((product, index) => {
              const systemProduct = allSystemProducts.find(
                (p) => p.identifiers?.productId === product.productId,
              );
              const maxStock = systemProduct
                ? systemProduct.inventory?.availableQuantity || 0
                : Infinity;

              return (
                <div key={index} className="flex gap-4 items-center">
                  <div className="flex-1">
                    <div className="flex flex-col">
                      <input
                        placeholder="Product Name"
                        value={product.name}
                        readOnly
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 ml-1 font-mono uppercase tracking-tight">
                        {product.productId}
                      </span>
                    </div>
                  </div>
                  <div className="w-32 relative">
                    <input
                      type="number"
                      placeholder="Qty"
                      value={product.quantity}
                      min="10"
                      max={maxStock !== Infinity ? maxStock : undefined}
                      onChange={(e) => {
                        const newProducts = [...formData.products];
                        // Allow empty string or 0 while typing
                        const rawVal = e.target.value;
                        // If empty, set to 0 or '' but store as number for state?
                        // standard pattern: parse to int, if NaN use 0
                        let val = parseInt(rawVal) || 0;

                        if (val < 0) val = 0;
                        // Clamp max
                        if (val > maxStock) val = maxStock;

                        newProducts[index].quantity = val;
                        setFormData((prev) => ({
                          ...prev,
                          products: newProducts,
                        }));
                      }}
                      onBlur={() => {
                        if (product.quantity < 10) {
                          const newProducts = [...formData.products];
                          let newVal = 10;
                          // Ensure we don't exceed maxStock even when enforcing min 10
                          if (maxStock !== Infinity && newVal > maxStock) {
                            newVal = maxStock;
                          }
                          newProducts[index].quantity = newVal;
                          setFormData((prev) => ({
                            ...prev,
                            products: newProducts,
                          }));
                        }
                      }}
                      className={`w-full px-4 py-2 rounded-lg border focus:ring-2 outline-none ${
                        product.quantity > 0 && product.quantity < 10
                          ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                          : "border-gray-300 focus:ring-primary-500"
                      }`}
                    />
                    {maxStock !== Infinity && product.quantity >= maxStock && (
                      <div className="absolute top-full left-0 text-xs text-red-500 mt-1 font-medium whitespace-nowrap">
                        Max Available: {maxStock}
                      </div>
                    )}
                    {product.quantity > 0 && product.quantity < 10 && (
                      <div className="absolute top-full left-0 text-xs text-red-500 mt-1 font-medium whitespace-nowrap">
                        Minimum Qty: 10
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newProducts = formData.products.filter(
                        (_, i) => i !== index,
                      );
                      setFormData((prev) => ({
                        ...prev,
                        products: newProducts,
                      }));
                    }}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              );
            })}
            {formData.products.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                No products added yet. Click "+ Add Product" to add available
                inventory.
              </p>
            )}
          </div>

          <div className="flex justify-end items-center pt-4 border-t border-gray-100">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-primary-900 text-white font-bold hover:bg-primary-800 shadow-md transition-colors"
              >
                Save Vendor
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

const DeleteConfirmationModal = ({ vendorName, onClose, onConfirm }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 text-center">
      <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-8 h-8 text-red-500" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Vendor?</h3>
      <p className="text-gray-500 mb-6">
        Are you sure you want to delete{" "}
        <span className="font-bold text-gray-800">"{vendorName}"</span>? This
        action cannot be undone.
      </p>
      <div className="flex gap-3 justify-center">
        <button
          onClick={onClose}
          className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="px-6 py-2.5 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 shadow-lg shadow-red-500/30 transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
);

export default AdminVendors;
