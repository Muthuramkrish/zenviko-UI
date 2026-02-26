import { API_BASE_URL } from './product.js';

// Helper function to get auth token from localStorage
const getAuthToken = () => {
  const user = localStorage.getItem('currentUser');
  if (user) {
    try {
      const parsedUser = JSON.parse(user);
      return parsedUser.token;
    } catch (error) {
      console.error('Error parsing user token:', error);
      localStorage.removeItem('currentUser');
      return null;
    }
  }
  return null;
};

// Helper function to check if user is authenticated
export const isAuthenticated = () => {
  try {
    const user = localStorage.getItem('currentUser');
    if (!user) return false;

    const parsedUser = JSON.parse(user);

    // Check if token exists
    if (!parsedUser.token) return false;

    // Validate token format (JWT must have 3 parts)
    const token = parsedUser.token;
    const parts = token.split('.');
    if (parts.length !== 3) {
      localStorage.removeItem('currentUser');
      return false;
    }

    try {
      const payload = JSON.parse(atob(parts[1]));
      const currentTime = Date.now() / 1000;

      // If token has expiration, check it
      if (payload.exp && payload.exp < currentTime) {
        // Token expired, clean up
        localStorage.removeItem('currentUser');
        return false;
      }
    } catch (e) {
      // If we can't parse the token payload, it might still be valid
      // (some tokens don't have standard JWT format)
      console.warn('Could not parse token payload, but token exists');
    }

    return true;
  } catch (error) {
    console.error('Error checking authentication:', error);
    localStorage.removeItem('currentUser');
    return false;
  }
};

// Helper function to get current user info
export const getCurrentUser = () => {
  const user = localStorage.getItem('currentUser');
  if (user) {
    try {
      return JSON.parse(user);
    } catch (error) {
      console.error('Error parsing current user:', error);
      localStorage.removeItem('currentUser');
      return null;
    }
  }
  return null;
};

// Helper function to make authenticated API calls
const apiCall = async (url, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers
  };

  // If Content-Type is explicitly null/undefined (e.g. for FormData), remove it
  if (options.headers && options.headers['Content-Type'] === undefined) {
    delete headers['Content-Type'];
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      // Handle 401 Unauthorized specifically
      if (response.status === 401) {
        // Clear invalid token and redirect to login
        localStorage.removeItem('currentUser');
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Access denied. Please log in again.');
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed with status ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
};

// ================================
// AUTHENTICATION API CALLS
// ================================

// VALIDATE EMAIL
export const validateEmail = async (email) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/validate-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });

  const json = await response.json();

  if (!response.ok) {
    // Return validation result even if not ok (contains error details)
    return json;
  }

  return json;
};

// SIGN UP (REGISTER)
export const signUpUser = async (data = {}) => {
  try {
    console.log('Sending signup request with data:', {
      fullName: data.fullName ? 'provided' : 'missing',
      email: data.email ? 'provided' : 'missing',
      mobile: data.mobile ? 'provided' : 'missing',
      password: data.password ? 'provided' : 'missing',
      termsAccepted: data.termsAccepted
    });

    const response = await fetch(`${API_BASE_URL}/api/user/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    // Get response text first
    const text = await response.text();
    let errorData;

    // Try to parse as JSON
    if (text && text.trim() !== '') {
      try {
        errorData = JSON.parse(text);
      } catch (parseError) {
        console.error('Failed to parse error response:', text);
        errorData = { message: `Server error: ${response.status} ${response.statusText}` };
      }
    } else {
      errorData = { message: `Server error: ${response.status} ${response.statusText}` };
    }

    if (!response.ok) {
      console.error('Signup error details:', errorData);
      const error = new Error(errorData.error || errorData.message || `Signup failed: ${response.status}`);
      error.details = errorData;
      throw error;
    }

    // Parse success response
    let json;
    if (text && text.trim() !== '') {
      try {
        json = JSON.parse(text);
      } catch (parseError) {
        json = { message: 'Registration successful' };
      }
    } else {
      json = { message: 'Registration successful' };
    }

    return json;
  } catch (error) {
    // If it's already our custom error, rethrow it
    if (error.message) {
      throw error;
    }
    // Otherwise, wrap it
    throw new Error(error.message || 'Failed to register. Please try again.');
  }
};

export const signInUser = async (data = {}) => {
  const response = await fetch(`${API_BASE_URL}/api/user/signin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  // Parse the response body first
  const json = await response.json();

  if (!response.ok) {
    // Create error object with response data for better error handling
    const error = new Error(json.message || `Login failed: ${response.status}`);
    error.response = response;
    error.type = json.type;
    error.suggestion = json.suggestion;
    throw error;
  }

  // Store user data and token for future requests
  if (json.user && json.token) {
    const userWithToken = { ...json.user, token: json.token };
    localStorage.setItem('currentUser', JSON.stringify(userWithToken));
  }

  return json;
};

export const googleLoginApi = async (token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Google auth failed");
    }
    return data;
  } catch (error) {
    throw error;
  }
};

// ================================
// USER PROFILE API CALLS
// ================================

// Get User Profile
export const getUserProfile = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/profile`);
};

// Get User Data (alias for getUserProfile for compatibility)
export const getUserData = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/data`);
};

// ================================
// FAVORITES API CALLS
// ================================

// Get Favorites
export const getFavorites = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/favorites`);
};

// Add to Favorites
export const addToFavorites = async (product) => {
  return await apiCall(`${API_BASE_URL}/api/user/favorites`, {
    method: 'POST',
    body: JSON.stringify({ product })
  });
};

// Remove from Favorites
export const removeFromFavorites = async (productId) => {
  return await apiCall(`${API_BASE_URL}/api/user/favorites/${productId}`, {
    method: 'DELETE'
  });
};

// Clear Favorites
export const clearFavorites = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/favorites`, {
    method: 'DELETE'
  });
};

// ================================
// CART API CALLS
// ================================

// Get Cart
export const getCart = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/cart`);
};

// Add to Cart
export const addToCart = async (product, quantity = 1) => {
  return await apiCall(`${API_BASE_URL}/api/user/cart`, {
    method: 'POST',
    body: JSON.stringify({ product, quantity })
  });
};

// Update Cart Item Quantity
export const updateCartQuantity = async (productId, quantity) => {
  return await apiCall(`${API_BASE_URL}/api/user/cart/${productId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity })
  });
};

// Remove from Cart
export const removeFromCart = async (productId) => {
  return await apiCall(`${API_BASE_URL}/api/user/cart/${productId}`, {
    method: 'DELETE'
  });
};

// Clear Cart
export const clearCart = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/cart`, {
    method: 'DELETE'
  });
};

// Sync Cart from Frontend
export const syncCart = async (cartItems) => {
  return await apiCall(`${API_BASE_URL}/api/user/cart/sync`, {
    method: 'POST',
    body: JSON.stringify({ cartItems })
  });
};

// ================================
// ADDRESS MANAGEMENT API CALLS
// ================================

// Get All Addresses
export const getAddresses = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/addresses`);
};

// Save Address (Create or Update)
export const saveAddress = async (address) => {
  return await apiCall(`${API_BASE_URL}/api/user/addresses`, {
    method: 'POST',
    body: JSON.stringify({ address })
  });
};

// Delete Address
export const deleteAddress = async (addressId) => {
  return await apiCall(`${API_BASE_URL}/api/user/addresses/${addressId}`, {
    method: 'DELETE'
  });
};

// ================================
// COMPANY ADDRESS MANAGEMENT API CALLS
// ================================

// Get All Company Addresses
export const getCompanyAddresses = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/company-addresses`);
};

// Save Company Address (Create or Update)
export const saveCompanyAddress = async (addressData) => {
  return await apiCall(`${API_BASE_URL}/api/user/company-addresses`, {
    method: 'POST',
    body: JSON.stringify({ address: addressData })
  });
};

// Delete Company Address
export const deleteCompanyAddress = async (addressId) => {
  return await apiCall(`${API_BASE_URL}/api/user/company-addresses/${addressId}`, {
    method: 'DELETE'
  });
};

// ================================
// CHECKOUT/ORDER API CALLS
// ================================

// Create Order (Checkout)
export const createOrder = async (orderData) => {
  return await apiCall(`${API_BASE_URL}/api/user/orders`, {
    method: 'POST',
    body: JSON.stringify(orderData)
  });
};

// Get User Orders
export const getUserOrders = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/orders`);
};

// Get Single Order by ID
export const getOrderById = async (orderId) => {
  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}`);
};

// Update Order Status
export const updateOrderStatus = async (orderId, status, trackingId = null) => {
  const body = { status };
  if (trackingId) {
    body.trackingId = trackingId;
  }
  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify(body)
  });
};

// Cancel Order
export const cancelOrder = async (orderId, cancellationReason = '') => {
  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}/cancel`, {
    method: 'PUT',
    body: JSON.stringify({ cancellationReason })
  });
};

// Return Order
// Return Order
export const returnOrder = async (orderId, returnData) => {
  const isFormData = returnData instanceof FormData;

  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}/return`, {
    method: 'PUT',
    body: isFormData ? returnData : JSON.stringify({ returnReason: returnData }),
    headers: isFormData ? { 'Content-Type': undefined } : { 'Content-Type': 'application/json' }
  });
};

// Update Order Shipping Information
export const updateOrderShipping = async (orderId, shippingData) => {
  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}/shipping`, {
    method: 'PUT',
    body: JSON.stringify(shippingData)
  });
};

// Update Order Instructions
export const updateOrderInstructions = async (orderId, instructions) => {
  return await apiCall(`${API_BASE_URL}/api/user/orders/${orderId}/instructions`, {
    method: 'PUT',
    body: JSON.stringify({ instructions })
  });
};

// ================================
// BULK ORDER API CALLS
// ================================

// Create Bulk Order
export const createBulkOrder = async (bulkOrderData) => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders`, {
    method: 'POST',
    body: JSON.stringify(bulkOrderData)
  });
};

// Get User Bulk Orders
export const getUserBulkOrders = async () => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders`);
};

// Get Single Bulk Order by ID
export const getBulkOrderById = async (bulkOrderId) => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}`);
};

// Update Bulk Order Status
export const updateBulkOrderStatus = async (bulkOrderId, updateData) => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}/status`, {
    method: 'PUT',
    body: JSON.stringify(updateData)
  });
};

// Cancel Bulk Order
export const cancelBulkOrder = async (bulkOrderId, cancellationReason = '') => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}/cancel`, {
    method: 'PUT',
    body: JSON.stringify({ cancellationReason })
  });
};

// Update Bulk Order Company Information
export const updateBulkOrderCompanyInfo = async (bulkOrderId, companyAddressId) => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}/company-info`, {
    method: 'PUT',
    body: JSON.stringify({ companyAddressId })
  });
};

// Return Bulk Order
export const returnBulkOrder = async (bulkOrderId, returnData) => {
  const isFormData = returnData instanceof FormData;

  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}/return`, {
    method: 'PUT',
    body: isFormData ? returnData : JSON.stringify(returnData),
    headers: isFormData ? { 'Content-Type': undefined } : { 'Content-Type': 'application/json' }
  });
};

// Update Bulk Order Instructions
export const updateBulkOrderInstructions = async (bulkOrderId, instructions) => {
  return await apiCall(`${API_BASE_URL}/api/user/bulk-orders/${bulkOrderId}/instructions`, {
    method: 'PUT',
    body: JSON.stringify({ instructions })
  });
};