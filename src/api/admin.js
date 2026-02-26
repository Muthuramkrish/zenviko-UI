// src/api/admin.js
// Admin API endpoints - Updated
import { API_BASE_URL } from "./product.js";

const getAdminToken = () => {
  const admin = localStorage.getItem("currentAdmin");
  if (admin) {
    try {
      return JSON.parse(admin).token;
    } catch {
      localStorage.removeItem("currentAdmin");
    }
  }
  return null;
};

const adminApiCall = async (url, options = {}) => {
  const token = getAdminToken();
  if (!token) throw new Error("No authentication token found. Please log in again.");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    if (res.status === 401) {
      // Try to get error details
      let errorData = {};
      try {
        errorData = await res.json();
      } catch (e) {
        // If JSON parsing fails, continue with default behavior
      }

      // Handle different session error types
      if (errorData.type === "session_replaced") {
        // Log the automatic logout before clearing storage
        try {
          await fetch(`${API_BASE_URL}/api/admin/logout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            }
          }).catch(() => {
            // Silently fail if logout logging fails
            console.warn('Failed to log automatic logout');
          });
        } catch (logError) {
          console.warn('Error logging automatic logout:', logError);
        }

        localStorage.removeItem("currentAdmin");
        localStorage.removeItem("currentUser");



        throw new Error("Session replaced. You have been logged out.");
      } else if (errorData.type === "session_expired" || errorData.type === "no_active_session") {
        // Log the automatic logout for expired sessions
        try {
          await fetch(`${API_BASE_URL}/api/admin/logout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            }
          }).catch(() => {
            console.warn('Failed to log automatic logout');
          });
        } catch (logError) {
          console.warn('Error logging automatic logout:', logError);
        }

        localStorage.removeItem("currentAdmin");
        localStorage.removeItem("currentUser");

        throw new Error("Session expired. Please log in again.");
      } else {
        // Default 401 handling
        localStorage.removeItem("currentAdmin");
        localStorage.removeItem("currentUser");
        throw new Error("Session expired. Please log in again.");
      }
    }
    if (res.status === 404) {
      throw new Error(`API endpoint not found (${url}). Check backend route.`);
    }
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Error ${res.status}: ${res.statusText}`);
  }

  return res.json();
};

// AUTH
export const adminLogin = async (credentials) => {
  const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Login failed");

  if (json.admin && json.token) {
    const adminWithToken = { ...json.admin, token: json.token };
    localStorage.setItem("currentAdmin", JSON.stringify(adminWithToken));
  }
  return json;
};

// LOGOUT
export const adminLogoutWithLog = async () => {
  try {
    // Call logout endpoint to create log
    await adminApiCall(`${API_BASE_URL}/api/admin/logout`, {
      method: "POST",
    });
  } catch (error) {
    console.error('Error logging logout:', error);
    // Don't throw error - still allow logout even if logging fails
  } finally {
    // Always clear local storage
    localStorage.removeItem("currentAdmin");
  }
};

// USER MANAGEMENT
export const getAllUsers = (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  return adminApiCall(`${API_BASE_URL}/api/admin/users?${queryString}`);
};
export const getUserById = (id) => adminApiCall(`${API_BASE_URL}/api/admin/users/${id}`);
export const updateUserRole = (id, data) =>
  adminApiCall(`${API_BASE_URL}/api/admin/users/${id}/role`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
export const changeUserStatus = (id, data) =>
  adminApiCall(`${API_BASE_URL}/api/admin/users/${id}/status`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const createUser = (data) =>
  adminApiCall(`${API_BASE_URL}/api/admin/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });

export const fetchNextEmployeeId = () =>
  adminApiCall(`${API_BASE_URL}/api/admin/users/next-employee-id`);

// ORDERS
export const getAllOrders = () => adminApiCall(`${API_BASE_URL}/api/admin/orders`);

// Added /status to match backend route
export const updateOrderStatus = async (userId, orderId, data) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/admin/orders/${userId}/${orderId}/status`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    }
  );
};

export const processReplacementOrder = async (userId, orderId) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/admin/orders/${userId}/${orderId}/process-replacement`,
    {
      method: 'POST',
    }
  );
};

//
// ================================
//
// ================================
// 📊 REPORTS (Optional)
// ================================
//

// Get system summary stats
export const getAdminReports = async (url = `${API_BASE_URL}/api/admin/reports`) => {
  return await adminApiCall(url);
};

//
// ================================
// 📦 PRODUCTS MANAGEMENT
// ================================
//

// 1️⃣ Get all products from ALL collections
// GET /api/product?all=true&excludeCollection=users,logs,notifications,returnimages
export const getAllProducts = async () => {
  return await adminApiCall(
    `${API_BASE_URL}/api/product?all=true`
  );
};

// Get only active products count
export const getActiveProductsCount = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/product?all=true&status=active`);
};

// 2️⃣ Get products from a specific collection
// GET /api/product?collection=switches
export const getProductsByCollection = async (collectionName) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/product?collection=${collectionName}`
  );
};
// ✅ NEW: Get single product details from specific collection
// GET /api/product/:productId?collection=switches
export const getProductDetails = async (productId, collectionName) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/product/${productId}?collection=${collectionName}`
  );
};

// 3️⃣ Import products from CSV
// POST /api/product/import
export const importProductsFromCSV = async (files, collectionName = "") => {
  const token = getAdminToken();
  const formData = new FormData();

  // append files
  if (Array.isArray(files)) {
    files.forEach((file) => formData.append("csvFiles", file));
  } else {
    formData.append("csvFiles", files);
  }

  // append collection name if provided
  if (collectionName && collectionName.trim()) {
    formData.append("collectionName", collectionName.trim());
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/product/import`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        // ❗ DO NOT set Content-Type for FormData
      },
      body: formData,
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem("currentAdmin");
        throw new Error("Session expired. Please log in again.");
      }

      let errorMessage = `Upload failed (${response.status})`;
      try {
        const errData = await response.json();
        errorMessage = errData.error || errData.message || errorMessage;
      } catch {
        const text = await response.text().catch(() => "");
        if (text) errorMessage = text;
      }

      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (err) {
    throw err;
  }
};

// 4️⃣ Create new product
// POST /api/product
export const createProduct = async (productData, collectionName = "products") => {
  return await adminApiCall(`${API_BASE_URL}/api/product`, {
    method: "POST",
    body: JSON.stringify({ ...productData, collection: collectionName }),
  });
};

// 5️⃣ Update product
// PUT /api/product/:id?collection=switches
export const updateProduct = async (productId, productData, collectionName = "products") => {
  return await adminApiCall(
    `${API_BASE_URL}/api/product/${productId}?collection=${collectionName}`,
    {
      method: "PUT",
      body: JSON.stringify(productData),
    }
  );
};

// 6️⃣ Bulk Discount
export const applyBulkDiscount = async (payload) => {
  return await adminApiCall(`${API_BASE_URL}/api/product/bulk-discount`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

// 7️⃣ Preview IDs
export const getPreviewIds = async (productData) => {
  return await adminApiCall(`${API_BASE_URL}/api/product/preview-ids`, {
    method: "POST",
    body: JSON.stringify(productData),
  });
};
// 8️⃣ Bulk Generate IDs
export const bulkGenerateIds = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/product/bulk-generate-ids`, {
    method: "POST",
  });
};

// 9️⃣ Bulk Update Attributes
export const bulkUpdateAttributes = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/product/bulk-update-attributes`, {
    method: "POST",
  });
};

// 6️⃣ Delete product (mark as discontinued)
// DELETE /api/product/:id?collection=switches
export const deleteProduct = async (productId, collectionName = "products") => {
  return await adminApiCall(
    `${API_BASE_URL}/api/product/${productId}?collection=${collectionName}`,
    {
      method: "DELETE",
    }
  );
};

// Order Assignment Functions
export const getStaffMembers = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/admin/staff-members`);
};

export const assignOrderToStaff = async (userId, orderId, staffId) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/admin/orders/${userId}/${orderId}/assign`,
    {
      method: 'PUT',
      body: JSON.stringify({ staffId }),
    }
  );
};

export const unassignOrder = async (userId, orderId) => {
  return await adminApiCall(
    `${API_BASE_URL}/api/admin/orders/${userId}/${orderId}/unassign`,
    {
      method: 'PUT',
    }
  );
};

export const getMyAssignedOrders = async () => {
  return await adminApiCall(`${API_BASE_URL}/api/admin/my-assigned-orders`);
};
