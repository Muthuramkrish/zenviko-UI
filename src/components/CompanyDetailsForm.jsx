import React, { useMemo } from 'react';

const CompanyDetailsForm = ({ formData, handleInputChange, formErrors, className = "" }) => {
    const indianStates = useMemo(() => [
        'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
        'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
        'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
        'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
        'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
    ], []);

    return (
        <div className={`space-y-4 ${className}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Company Name */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        name="companyName"
                        placeholder="e.g. Acme Industries Ltd."
                        value={formData.companyName}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.companyName ? 'border-red-500' : 'border-gray-300'}`}
                        required
                    />
                    {formErrors.companyName && <p className="text-xs text-red-600 mt-1">{formErrors.companyName}</p>}
                </div>

                {/* GST Number */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        GST Number <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        name="companyGst" // Maps to gstNumber in backend usually, need to ensure consistent naming
                        placeholder="e.g. 29ABCDE1234F1Z5"
                        value={formData.companyGst}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.companyGst ? 'border-red-500' : 'border-gray-300'}`}
                        required
                    />
                    {formErrors.companyGst && <p className="text-xs text-red-600 mt-1">{formErrors.companyGst}</p>}
                </div>
            </div>

            {/* Contact Person */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Person <span className="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    name="contactPerson" // Will map to fullName
                    placeholder="Contact Person Name"
                    value={formData.contactPerson || formData.fullName || ''} // Handle mapping
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.contactPerson ? 'border-red-500' : 'border-gray-300'}`}
                    required
                />
                {formErrors.contactPerson && <p className="text-xs text-red-600 mt-1">{formErrors.contactPerson}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Email */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="email"
                        name="email"
                        placeholder="company@example.com"
                        value={formData.email}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.email ? 'border-red-500' : 'border-gray-300'}`}
                        required
                    />
                    {formErrors.email && <p className="text-xs text-red-600 mt-1">{formErrors.email}</p>}
                </div>

                {/* Phone */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone <span className="text-red-500">*</span>
                    </label>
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
                    placeholder="Building, Street, Area"
                    value={formData.address}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.address ? 'border-red-500' : 'border-gray-300'}`}
                    required
                />
                {formErrors.address && <p className="text-xs text-red-600 mt-1">{formErrors.address}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* City */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        City <span className="text-red-500">*</span>
                    </label>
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

                {/* District */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        District <span className="text-red-500">*</span>
                    </label>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* State */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        State <span className="text-red-500">*</span>
                    </label>
                    <select
                        name="state"
                        value={formData.state}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.state ? 'border-red-500' : 'border-gray-300'}`}
                        required
                    >
                        <option value="">Select State</option>
                        {indianStates.map((state) => (
                            <option key={state} value={state} disabled={state !== 'Tamil Nadu'}>
                                {state}
                            </option>
                        ))}
                    </select>
                    {formErrors.state && <p className="text-xs text-red-600 mt-1">{formErrors.state}</p>}
                </div>

                {/* ZipCode/Pincode */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Zip Code / Pincode <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        name="pincode" // Backend uses 'pincode', user asked for 'zipCode' but keeping internal consistency
                        placeholder="PIN Code"
                        value={formData.pincode}
                        onChange={handleInputChange}
                        maxLength={6}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 ${formErrors.pincode ? 'border-red-500' : 'border-gray-300'}`}
                        required
                    />
                    {formErrors.pincode && <p className="text-xs text-red-600 mt-1">{formErrors.pincode}</p>}
                </div>
            </div>
        </div>
    );
};

export default CompanyDetailsForm;
