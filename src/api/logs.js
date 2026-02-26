// src/api/logs.js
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
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem("currentAdmin");
      throw new Error("Session expired. Please log in again.");
    }
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Error ${res.status}: ${res.statusText}`);
  }

  return res.json();
};

/**
 * Get all logs with filtering and pagination
 */
export const getAllLogs = async (params = {}) => {
  const queryParams = new URLSearchParams();

  if (params.category) queryParams.append('category', params.category);
  if (params.action) queryParams.append('action', params.action);
  if (params.adminId) queryParams.append('adminId', params.adminId);
  if (params.startDate) queryParams.append('startDate', params.startDate);
  if (params.endDate) queryParams.append('endDate', params.endDate);
  if (params.search) queryParams.append('search', params.search);
  if (params.page) queryParams.append('page', params.page);
  if (params.limit) queryParams.append('limit', params.limit);

  return await adminApiCall(
    `${API_BASE_URL}/api/admin/logs?${queryParams.toString()}`
  );
};

/**
 * Get logs by admin ID
 */
export const getLogsByAdmin = async (adminId, params = {}) => {
  const queryParams = new URLSearchParams();

  if (params.page) queryParams.append('page', params.page);
  if (params.limit) queryParams.append('limit', params.limit);

  return await adminApiCall(
    `${API_BASE_URL}/api/admin/logs/admin/${adminId}?${queryParams.toString()}`
  );
};

/**
 * Get logs by category
 */
export const getLogsByCategory = async (category, params = {}) => {
  const queryParams = new URLSearchParams();

  if (params.page) queryParams.append('page', params.page);
  if (params.limit) queryParams.append('limit', params.limit);

  return await adminApiCall(
    `${API_BASE_URL}/api/admin/logs/category/${category}?${queryParams.toString()}`
  );
};

/**
 * Get log statistics
 */
export const getLogStats = async (params = {}) => {
  const queryParams = new URLSearchParams();

  if (params.startDate) queryParams.append('startDate', params.startDate);
  if (params.endDate) queryParams.append('endDate', params.endDate);

  return await adminApiCall(
    `${API_BASE_URL}/api/admin/logs/stats?${queryParams.toString()}`
  );
};

/**
 * Delete old logs (cleanup)
 */
export const deleteOldLogs = async (daysToKeep = 90) => {
  return await adminApiCall(`${API_BASE_URL}/api/admin/logs/cleanup`, {
    method: 'POST',
    body: JSON.stringify({ daysToKeep })
  });
};

/**
 * Create a new log entry manually
 */
export const createLog = async (logData) => {
  return await adminApiCall(`${API_BASE_URL}/api/admin/logs`, {
    method: 'POST',
    body: JSON.stringify(logData)
  });
};