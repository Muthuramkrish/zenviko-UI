import axios from 'axios';
import { API_BASE_URL } from './product.js';

const API_URL = `${API_BASE_URL}/api`;

const getAdminToken = () => {
    const admin = localStorage.getItem("currentAdmin");
    if (admin) {
        try {
            return JSON.parse(admin).token;
        } catch {
            return null;
        }
    }
    return null;
};

export const getReviews = async (productId) => {
    const response = await axios.get(`${API_URL}/reviews/${productId}?limit=50`);
    return response.data;
};

export const addReview = async (reviewData) => {
    const response = await axios.post(`${API_URL}/reviews`, reviewData);
    return response.data;
};

export const replyToReview = async (reviewId, replyText) => {
    const token = getAdminToken();
    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };
    const response = await axios.post(`${API_URL}/reviews/${reviewId}/reply`, { replyText }, config);
    return response.data;
};



export const getAllReviews = async (params) => {
    const { page = 1, limit = 10, search = '', rating = '', minRating = '', maxRating = '', productId = '', productIds = '' } = params || {};
    const query = new URLSearchParams({
        page,
        limit,
        search,
        rating,
        minRating,
        maxRating,
        productId,
        productIds
    }).toString();

    const token = getAdminToken();
    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const response = await axios.get(`${API_URL}/reviews/admin/all?${query}`, config);
    return response.data;
};
