import { API_BASE_URL } from './product.js';

/**
 * ===========================
 * 🚚 ORDER TRACKING API CALLS
 * ===========================
 */

// Track order by Order ID/Tracking ID + Email (Public - No authentication needed)
export const trackOrderPublic = async (identifier, email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tracking/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ identifier, email })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to track order');
    }

    return data;
  } catch (error) {
    console.error('Track order error:', error);
    throw error;
  }
};

// Get tracking info by identifier (Authenticated users)
export const getTrackingInfo = async (identifier) => {
  try {
    const user = localStorage.getItem('currentUser');
    let token = null;
    
    if (user) {
      try {
        const parsedUser = JSON.parse(user);
        token = parsedUser.token;
      } catch (error) {
        console.error('Error parsing user token:', error);
      }
    }

    const headers = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/tracking/${identifier}`, {
      method: 'GET',
      headers: headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get tracking info');
    }

    return data;
  } catch (error) {
    console.error('Get tracking info error:', error);
    throw error;
  }
};