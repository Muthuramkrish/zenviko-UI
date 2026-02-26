import axios from "axios";
import { API_BASE_URL } from "./product.js";

const API_URL = `${API_BASE_URL}/api/vendors`;

// Helper to get auth header
const getAuthHeader = () => {
    const userStr = localStorage.getItem("currentUser") || localStorage.getItem("currentAdmin");
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            if (user.token) {
                return { Authorization: `Bearer ${user.token}` };
            }
        } catch (e) {
            console.error("Error parsing user token", e);
        }
    }
    return {};
};

// Admin/Public Vendor Fetch
export const getVendors = async () => {
    try {
        const response = await axios.get(API_URL, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const getVendorById = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/${id}`, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const createVendor = async (vendorData) => {
    try {
        const response = await axios.post(API_URL, vendorData, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const updateVendor = async (id, vendorData) => {
    try {
        const response = await axios.put(`${API_URL}/${id}`, vendorData, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const deleteVendor = async (id) => {
    try {
        const response = await axios.delete(`${API_URL}/${id}`, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

// Vendor Registration & Dashboard
export const registerVendor = async (data) => {
    try {
        const response = await axios.post(`${API_URL}/register`, data, { headers: { 'Content-Type': 'application/json' } });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const verifyVendorEmail = async (token) => {
    try {
        const response = await axios.get(`${API_URL}/verify-email?token=${token}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};

export const getMyProducts = async () => {
    try {
        const response = await axios.get(`${API_URL}/me/products`, { headers: getAuthHeader() });
        return response.data;
    } catch (error) {
        throw error.response?.data || error.message;
    }
};
