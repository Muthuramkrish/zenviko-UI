import { API_BASE_URL } from './product.js';

/**
 * Send OTP to user's email for verification
 */
export const sendOTP = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.message || 'Failed to send OTP');
      error.type = data.type;
      error.suggestion = data.suggestion;
      error.response = response;
      throw error;
    }

    return data;
  } catch (error) {
    // console.error('Error sending OTP:', error);
    throw error;
  }
};

/**
 * Verify OTP entered by user
 */
export const verifyOTP = async (email, otp) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, otp }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Invalid OTP');
    }

    return data;
  } catch (error) {
    // console.error('Error verifying OTP:', error);
    throw error;
  }
};

/**
 * Resend OTP to user's email
 */
export const resendOTP = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/resend-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to resend OTP');
    }

    return data;
  } catch (error) {
    // console.error('Error resending OTP:', error);
    throw error;
  }
};

/**
 * Send password reset OTP to user's email
 */
export const sendPasswordResetOTP = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to send password reset code');
    }

    return data;
  } catch (error) {
    // console.error('Error sending password reset OTP:', error);
    throw error;
  }
};

/**
 * Verify password reset OTP
 */
export const verifyPasswordResetOTP = async (email, otp) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify-reset-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, otp }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Invalid OTP');
    }

    return data;
  } catch (error) {
    // console.error('Error verifying password reset OTP:', error);
    throw error;
  }
};

/**
 * Reset password after OTP verification
 */
export const resetPassword = async (email, otp, newPassword) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, otp, newPassword }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to reset password');
    }

    return data;
  } catch (error) {
    // console.error('Error resetting password:', error);
    throw error;
  }
};

/**
 * Resend password reset OTP
 */
export const resendPasswordResetOTP = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/resend-reset-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to resend password reset code');
    }

    return data;
  } catch (error) {
    // console.error('Error resending password reset OTP:', error);
    throw error;
  }
};

/**
 * Send OTP to user's mobile number for verification
 */
export const sendMobileOTP = async (mobile) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/send-mobile-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mobile }),
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.message || 'Failed to send mobile OTP');
      error.type = data.type;
      error.response = response;
      throw error;
    }

    return data;
  } catch (error) {
    // console.error('Error sending mobile OTP:', error);
    throw error;
  }
};

/**
 * Verify mobile OTP entered by user
 */
export const verifyMobileOTP = async (mobile, otp) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify-mobile-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mobile, otp }),
    });

    // Get response text first
    const text = await response.text();
    
    // Try to parse as JSON
    let data;
    if (text && text.trim() !== '') {
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        // If parsing fails, create a data object with the text
        console.error('Failed to parse response as JSON:', text);
        throw new Error('Invalid response from server. Please try again.');
      }
    } else {
      // Empty response
      if (!response.ok) {
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }
      data = { success: true, message: 'Mobile number verified successfully' };
    }

    if (!response.ok) {
      const error = new Error(data.message || 'Invalid mobile OTP');
      error.type = data.type;
      error.response = response;
      throw error;
    }

    return data;
  } catch (error) {
    // If it's already our custom error with message, rethrow it
    if (error.message && error.message !== 'Failed to fetch') {
      throw error;
    }
    // Network errors or other issues
    throw new Error(error.message || 'Failed to verify mobile OTP. Please check your connection and try again.');
  }
};

/**
 * Resend mobile OTP to user's mobile number
 */
export const resendMobileOTP = async (mobile) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/resend-mobile-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mobile }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to resend mobile OTP');
    }

    return data;
  } catch (error) {
    // console.error('Error resending mobile OTP:', error);
    throw error;
  }
};