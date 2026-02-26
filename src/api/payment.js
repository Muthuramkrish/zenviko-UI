import { API_BASE_URL } from './product.js';

// Helper to get token
const getAuthToken = () => {
    const user = localStorage.getItem('currentUser');
    if (user) {
        try {
            const parsedUser = JSON.parse(user);
            return parsedUser.token;
        } catch (error) {
            console.error('Error parsing user token:', error);
            return null;
        }
    }
    return null;
};

// Helper for authenticated requests
const apiCall = async (endpoint, options = {}) => {
    const token = getAuthToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || `Request failed: ${response.status}`);
    }

    return data;
};

export const createRazorpayOrder = async (amount) => {
    return await apiCall('/api/payment/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({ amount })
    });
};

export const verifyRazorpayPayment = async (paymentData) => {
    return await apiCall('/api/payment/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify(paymentData)
    });
};
