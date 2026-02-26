import React, { useState, useRef, useEffect } from 'react';
import { X, Mail, Lock, Eye, EyeOff, RefreshCw, ArrowLeft } from 'lucide-react';
import {
    sendPasswordResetOTP,
    verifyPasswordResetOTP,
    resetPassword,
    resendPasswordResetOTP
} from '../api/otp';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
    const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [resendTimer, setResendTimer] = useState(60);
    const [canResend, setCanResend] = useState(false);
    const inputRefs = useRef([]);

    // Password validation rules
    const passwordRules = [
        { id: 'len', regex: /.{8,}/, label: 'At least 8 characters' },
        { id: 'upper', regex: /[A-Z]/, label: 'One uppercase letter' },
        { id: 'lower', regex: /[a-z]/, label: 'One lowercase letter' },
        { id: 'num', regex: /[0-9]/, label: 'One number' },
        { id: 'special', regex: /[^A-Za-z0-9]/, label: 'One special character' },
    ];

    const getUnmetPasswordRules = (password) =>
        passwordRules.filter((r) => !r.regex.test(password || ''));

    const areAllPasswordRulesOk = (password) =>
        passwordRules.every((r) => r.regex.test(password || ''));

    // Timer for resend OTP
    useEffect(() => {
        if (!isOpen || step !== 2) {
            setResendTimer(60);
            setCanResend(false);
            return;
        }

        if (resendTimer > 0) {
            const timer = setTimeout(() => {
                setResendTimer(resendTimer - 1);
            }, 1000);
            return () => clearTimeout(timer);
        } else {
            setCanResend(true);
        }
    }, [resendTimer, isOpen, step]);

    // Reset state when modal closes
    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setEmail('');
            setOtp(['', '', '', '', '', '']);
            setNewPassword('');
            setConfirmPassword('');
            setError('');
            setSuccess('');
            setShowPassword(false);
            setShowConfirmPassword(false);
        }
    }, [isOpen]);

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!email.trim()) {
            setError('Please enter your email address');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Please enter a valid email address');
            return;
        }

        setIsLoading(true);

        try {
            await sendPasswordResetOTP(email);
            setSuccess('Password reset code sent to your email');
            setTimeout(() => {
                setStep(2);
                setSuccess('');
                setResendTimer(60);
                setCanResend(false);
            }, 1500);
        } catch (err) {
            setError(err.message || 'Failed to send reset code');
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpChange = (index, value) => {
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        setError('');

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text');
        const pastedOtp = pastedData.replace(/\D/g, '').slice(0, 6).split('');
        const newOtp = [...otp];
        pastedOtp.forEach((char, idx) => {
            if (idx < 6) newOtp[idx] = char;
        });
        setOtp(newOtp);
        const lastFilledIndex = Math.min(pastedOtp.length - 1, 5);
        inputRefs.current[lastFilledIndex]?.focus();
    };

    const handleOtpVerify = async () => {
        const otpValue = otp.join('');

        if (otpValue.length !== 6) {
            setError('Please enter all 6 digits');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await verifyPasswordResetOTP(email, otpValue);
            setSuccess('OTP verified! Set your new password');
            setTimeout(() => {
                setStep(3);
                setSuccess('');
            }, 1500);
        } catch (err) {
            setError(err.message || 'Invalid OTP. Please try again.');
            setOtp(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOTP = async () => {
        if (!canResend) return;

        setIsLoading(true);
        setError('');

        try {
            await resendPasswordResetOTP(email);
            setSuccess('New code sent successfully!');
            setResendTimer(60);
            setCanResend(false);
            setTimeout(() => setSuccess(''), 3000);
            setOtp(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
        } catch (err) {
            setError(err.message || 'Failed to resend code');
        } finally {
            setIsLoading(false);
        }
    };
    const handlePasswordReset = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        if (!newPassword || !confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        if (!areAllPasswordRulesOk(newPassword)) {
            setError('Password does not meet requirements');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setIsLoading(true);

        try {
            const otpValue = otp.join('');
            await resetPassword(email, otpValue, newPassword);
            setSuccess('Password reset successfully! You can now log in.');
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (err) {
            setError(err.message || 'Failed to reset password');
        } finally {
            setIsLoading(false);
        }
    };
    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
            setError('');
            setSuccess('');
        }
    };
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-slideUp">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    disabled={isLoading}
                    className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed z-10"
                    aria-label="Close"
                >
                    <X size={20} />
                </button>
                {/* Back Button */}
                {step > 1 && (
                    <button
                        onClick={handleBack}
                        disabled={isLoading}
                        className="absolute top-4 left-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed z-10"
                        aria-label="Back"
                    >
                        <ArrowLeft size={20} />
                    </button>
                )}

                {/* Header */}
                <div className="bg-gradient-to-br from-blue-600 to-blue-800 px-6 py-8 sm:px-8 sm:py-10 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-white/20 rounded-full mb-4 backdrop-blur-sm">
                        {step === 1 && <Mail className="w-8 h-8 sm:w-10 sm:h-10 text-white" />}
                        {step === 2 && <Mail className="w-8 h-8 sm:w-10 sm:h-10 text-white" />}
                        {step === 3 && <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-white" />}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                        {step === 1 && 'Forgot Password?'}
                        {step === 2 && 'Verify Code'}
                        {step === 3 && 'Set New Password'}
                    </h2>
                    <p className="text-blue-100 text-sm sm:text-base">
                        {step === 1 && "Enter your email to receive a reset code"}
                        {step === 2 && `Code sent to ${email}`}
                        {step === 3 && "Create a strong password"}
                    </p>
                </div>

                {/* Content */}
                <div className="px-6 py-8 sm:px-8 sm:py-10">
                    {/* Step 1: Email Input */}
                    {step === 1 && (
                        <form onSubmit={handleEmailSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setError('');
                                    }}
                                    placeholder="your@email.com"
                                    disabled={isLoading}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    autoFocus
                                />
                            </div>

                            {error && (
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm animate-shake">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                                    {success}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                            >
                                {isLoading ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Sending Code...
                                    </>
                                ) : (
                                    'Send Reset Code'
                                )}
                            </button>
                        </form>
                    )}

                    {/* Step 2: OTP Input */}
                    {step === 2 && (
                        <div className="space-y-6">
                            <div className="flex justify-center gap-2 sm:gap-3">
                                {otp.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={el => inputRefs.current[index] = el}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleOtpChange(index, e.target.value)}
                                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                        onPaste={handleOtpPaste}
                                        disabled={isLoading}
                                        className={`w-10 h-12 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold border-2 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed ${error
                                            ? 'border-blue-300 bg-blue-50'
                                            : success
                                                ? 'border-green-300 bg-green-50'
                                                : 'border-gray-300 hover:border-gray-400'
                                            }`}
                                        autoFocus={index === 0}
                                    />
                                ))}
                            </div>

                            {error && (
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm text-center animate-shake">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm text-center">
                                    {success}
                                </div>
                            )}

                            <button
                                onClick={handleOtpVerify}
                                disabled={isLoading || otp.some(digit => !digit)}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                            >
                                {isLoading ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Verifying...
                                    </>
                                ) : (
                                    'Verify Code'
                                )}
                            </button>

                            <div className="text-center">
                                <p className="text-gray-600 text-sm mb-2">
                                    Didn't receive the code?
                                </p>
                                {canResend ? (
                                    <button
                                        onClick={handleResendOTP}
                                        disabled={isLoading}
                                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold text-sm transition-colors disabled:opacity-50"
                                    >
                                        <RefreshCw size={16} />
                                        Resend Code
                                    </button>
                                ) : (
                                    <p className="text-gray-500 text-sm">
                                        Resend in <span className="font-semibold text-blue-600">{resendTimer}s</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Step 3: New Password */}
                    {step === 3 && (
                        <form onSubmit={handlePasswordReset} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            setError('');
                                        }}
                                        placeholder="Enter new password"
                                        disabled={isLoading}
                                        className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        disabled={isLoading}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {newPassword && !areAllPasswordRulesOk(newPassword) && (
                                    <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                        <p className="text-xs font-semibold text-gray-700 mb-2">
                                            Password must contain:
                                        </p>
                                        <ul className="space-y-1">
                                            {getUnmetPasswordRules(newPassword).map((r) => (
                                                <li key={r.id} className="text-xs text-gray-600 flex items-start">
                                                    <span className="text-blue-500 mr-2">•</span>
                                                    <span>{r.label}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Confirm Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            setError('');
                                        }}
                                        placeholder="Confirm new password"
                                        disabled={isLoading}
                                        className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        disabled={isLoading}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm animate-shake">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                                    {success}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading || !newPassword || !confirmPassword}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                            >
                                {isLoading ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Resetting Password...
                                    </>
                                ) : (
                                    'Reset Password'
                                )}
                            </button>
                        </form>
                    )}
                </div>
            </div>

            <style>{`
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideUp {
      from {
        transform: translateY(20px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
      20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
    .animate-slideUp { animation: slideUp 0.3s ease-out; }
    .animate-shake { animation: shake 0.4s ease-in-out; }
  `}</style>
        </div>
    );
};
export default ForgotPasswordModal;