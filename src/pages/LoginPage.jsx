import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Mail,
  Smartphone
} from "lucide-react";
import { signUpUser, signInUser, googleLoginApi, validateEmail } from "../api/user";
import { adminLogin } from "../api/admin";
import { sendOTP, verifyOTP, resendOTP, sendMobileOTP, verifyMobileOTP, resendMobileOTP } from "../api/otp";
import OTPModal from "../components/OTPModal";
import MobileOTPModal from "../components/MobileOTPModal";
import ForgotPasswordModal from "../components/ForgotPasswordModal";
import sideImage from "../assets/login.png";
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from "jwt-decode";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
if (!clientId) {
  console.error("Missing VITE_GOOGLE_CLIENT_ID in environment variables");
}

const initialForm = {
  signUp: { name: "", email: "", mobile: "", password: "", terms: false },
  signIn: { email: "", password: "" },
};

const LoginPage = ({ onLoginSuccess }) => {
  const [active, setActive] = useState(false);
  const [signupMethod, setSignupMethod] = useState('email'); // 'email' or 'mobile'
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const [form, setForm] = useState(initialForm);
  const [signUpMsg, setSignUpMsg] = useState({ msg: "", error: false });
  const [signInMsg, setSignInMsg] = useState({ msg: "", error: false });
  const [showSignUpPwd, setShowSignUpPwd] = useState(false);
  const [showSignInPwd, setShowSignInPwd] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState(null);
  const signInEmailRef = useRef(null);
  const signInPwdRef = useRef(null);
  const signUpPwdRef = useRef(null);
  const [showSignUpChecklist, setShowSignUpChecklist] = useState(false);
  const [signUpPwdFocused, setSignUpPwdFocused] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    // Prevent vertical scrolling on the body when the login page is mounted
    document.body.style.overflow = "hidden";

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);

    return () => {
      // Re-enable vertical scrolling when the component unmounts
      document.body.style.overflow = "auto";
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Email OTP Modal States
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingSignUpData, setPendingSignUpData] = useState(null);
  const pendingSignUpDataRef = useRef(null); // Ref to ensure data is always accessible
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  // Mobile OTP Modal States
  const [showMobileOTPModal, setShowMobileOTPModal] = useState(false);
  const [otpMobile, setOtpMobile] = useState("");
  const [isVerifyingMobile, setIsVerifyingMobile] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);


  const passwordRules = [
    { id: "len", regex: /.{8,}/, label: "At least 8 characters" },
    { id: "upper", regex: /[A-Z]/, label: "At least one uppercase letter" },
    { id: "lower", regex: /[a-z]/, label: "At least one lowercase letter" },
    { id: "num", regex: /[0-9]/, label: "At least one number" },
    {
      id: "special",
      regex: /[^A-Za-z0-9]/,
      label: "At least one special character",
    },
  ];

  const getUnmetPasswordRules = (password) =>
    passwordRules
      .filter((r) => !r.regex.test(password || ""))
      .map((r) => ({ id: r.id, label: r.label }));

  const areAllPasswordRulesOk = (password) =>
    passwordRules.every((r) => r.regex.test(password || ""));

  const handleSignUpChange = (e) => {
    const { name, value, type, checked } = e.target;

    // Format mobile number input (only digits, max 10)
    let processedValue = value;
    if (name === "mobile") {
      processedValue = value.replace(/\D/g, "").slice(0, 10);
    }

    setForm((f) => ({
      ...f,
      signUp: { ...f.signUp, [name]: type === "checkbox" ? checked : processedValue },
    }));
    if (name === "password") {
      setShowSignUpChecklist(true);
      setSignUpMsg((m) => (m.msg ? { ...m, msg: "" } : m));
    }
    if (name === "email") {
      setSignUpMsg((m) => (m.msg ? { ...m, msg: "" } : m));
    }
    if (name === "mobile") {
      setSignUpMsg((m) => (m.msg ? { ...m, msg: "" } : m));
    }
  };

  const handleSignInChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, signIn: { ...f.signIn, [name]: value } }));
    if (name === "password" || name === "email") {
      setSignInMsg((m) => (m.msg ? { ...m, msg: "" } : m));
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setIsLoggingIn(true);
      // Send the token to your backend
      const res = await googleLoginApi(credentialResponse.credential);

      if (res.success) {
        // Reusing your existing success logic
        const userInfo = {
          fullName: res.user?.fullName,
          email: res.user?.email,
          token: res.token,
          role: res.user?.role || "customer",
        };

        localStorage.setItem('currentUser', JSON.stringify(userInfo));

        setCurrentUser(userInfo);
        setSignInMsg({
          msg: "Google login successful! Redirecting...",
          error: false,
        });

        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess({
              ...userInfo,
              favorites: res.favorites || [],
              cart: res.cart || [],
            });
          }
        }, 1500);
      }
    } catch (error) {
      // console.error('Google login error:', error);
      setSignInMsg({ msg: "Google login failed. Please try again.", error: true });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleError = () => {
    setSignInMsg({ msg: "Google Sign In was unsuccessful. Try again later.", error: true });
  };

  const handleGoogleSignUpSuccess = async (credentialResponse) => {
    try {
      setIsSigningUp(true);
      const res = await googleLoginApi(credentialResponse.credential);

      if (res.success) {
        const userInfo = {
          fullName: res.user?.fullName,
          email: res.user?.email,
          token: res.token,
          role: res.user?.role || "customer",
        };

        localStorage.setItem('currentUser', JSON.stringify(userInfo));
        setCurrentUser(userInfo);

        setSignUpMsg({
          msg: "Google signup successful! Redirecting...",
          error: false,
        });

        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess({
              ...userInfo,
              favorites: res.favorites || [],
              cart: res.cart || [],
            });
          }
        }, 1500);
      }
    } catch (error) {
      setSignUpMsg({ msg: "Google signup failed. Please try again.", error: true });
    } finally {
      setIsSigningUp(false);
    }
  };

  const handleGoogleSignUpError = () => {
    setSignUpMsg({ msg: "Google Sign Up was unsuccessful. Try again later.", error: true });
  };


  const [isSigningUp, setIsSigningUp] = useState(false);

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (isSigningUp) return;

    const { name, email, mobile, password, terms } = form.signUp;

    // Common validations
    if (!name.trim() || !password.trim()) {
      setSignUpMsg({ msg: "Name and Password are required.", error: true });
      return;
    }

    if (!terms) {
      setSignUpMsg({ msg: "Please accept the terms and conditions", error: true });
      return;
    }

    if (!areAllPasswordRulesOk(password)) {
      setSignUpMsg({ msg: "Please satisfy all password requirements.", error: true });
      setShowSignUpChecklist(true);
      return;
    }

    // Prepare data
    const signUpData = {
      fullName: name.trim(),
      password: password,
      termsAccepted: terms,
      email: email.trim().toLowerCase() || undefined,
      mobile: mobile.trim() || undefined
    };

    setIsSigningUp(true);
    setSignUpMsg({ msg: "", error: false });

    try {
      // Method Specific Logic
      if (signupMethod === 'email') {
        if (!email.trim()) {
          setSignUpMsg({ msg: "Email is required for email registration.", error: true });
          setIsSigningUp(false);
          return;
        }

        // Email Validation
        try {
          const emailValidation = await validateEmail(email);
          if (!emailValidation.valid) {
            setSignUpMsg({ msg: emailValidation.message || "Invalid email.", error: true });
            setIsSigningUp(false);
            return;
          }
        } catch (err) {
          console.error("Email validation warning:", err);
        }

        setPendingSignUpData(signUpData);
        pendingSignUpDataRef.current = signUpData;

        setSignUpMsg({ msg: "Sending verification code to email...", error: false });

        console.log("Initiating sendOTP to:", email);
        await sendOTP(email);
        console.log("OTP sent successfully");

        setOtpEmail(email);
        setShowOTPModal(true);
        setSignUpMsg({ msg: "Check your email for the code.", error: false });

      } else {
        // Mobile Method
        if (!mobile.trim()) {
          setSignUpMsg({ msg: "Mobile number is required.", error: true });
          setIsSigningUp(false);
          return;
        }

        const mobileRegex = /^\d{10}$/;
        if (!mobileRegex.test(mobile)) {
          setSignUpMsg({ msg: "Invalid mobile number (10 digits required).", error: true });
          setIsSigningUp(false);
          return;
        }

        setPendingSignUpData(signUpData);
        pendingSignUpDataRef.current = signUpData;

        setSignUpMsg({ msg: "Sending verification code to mobile...", error: false });

        console.log("Initiating sendMobileOTP to:", mobile);
        await sendMobileOTP(mobile);
        console.log("Mobile OTP sent successfully");

        setOtpMobile(mobile);
        setShowMobileOTPModal(true);
        setSignUpMsg({ msg: "Check your mobile for the code.", error: false });
      }
    } catch (err) {
      console.error("Sign up error:", err);
      setSignUpMsg({ msg: err.message || "Failed to initiate registration.", error: true });
    } finally {
      setIsSigningUp(false);
    }
  };

  const completeRegistration = async (data) => {
    try {
      const res = await signUpUser(data);
      setSignUpMsg({ msg: res.message || "Registration successful!", error: false });

      // Reset and switch to login
      setForm(f => ({ ...f, signUp: initialForm.signUp }));
      setShowOTPModal(false);
      setShowMobileOTPModal(false);
      setPendingSignUpData(null);
      pendingSignUpDataRef.current = null;

      setTimeout(() => {
        setActive(false);
        // Pre-fill login
        if (data.email) setForm(f => ({ ...f, signIn: { ...f.signIn, email: data.email } }));
      }, 2000);
    } catch (err) {
      throw new Error(err.message || "Registration failed.");
    }
  };

  const handleOTPVerify = async (otp) => {
    setIsVerifying(true);
    try {
      console.log("Verifying Email OTP. Email:", otpEmail, "OTP:", otp);
      await verifyOTP(otpEmail, otp);

      // Verification successful, register user
      const data = pendingSignUpDataRef.current || pendingSignUpData;
      console.log("OTP Verified. Registering user with data:", data);

      if (!data) throw new Error("Session expired. Please sign up again.");

      await completeRegistration(data);

    } catch (err) {
      console.error("Email OTP Verification Error:", err);
      setSignUpMsg({ msg: err.message || "Verification failed.", error: true });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleMobileOTPVerify = async (otp) => {
    setIsVerifyingMobile(true);
    try {
      console.log("Verifying Mobile OTP. Mobile:", otpMobile, "OTP:", otp);
      await verifyMobileOTP(otpMobile, otp);

      const data = pendingSignUpDataRef.current || pendingSignUpData;
      console.log("Mobile OTP Verified. Registering user with data:", data);

      if (!data) throw new Error("Session expired. Please sign up again.");

      await completeRegistration(data);

    } catch (err) {
      console.error("Mobile OTP Verification Error:", err);
      setSignUpMsg({ msg: err.message || "Mobile verification failed.", error: true });
    } finally {
      setIsVerifyingMobile(false);
    }
  };

  const handleResendMobileOTP = async () => {
    try {
      await resendMobileOTP(otpMobile);
    } catch (err) {
      throw new Error(err?.message || "Failed to resend mobile OTP.");
    }
  };

  const handleResendOTP = async () => {
    try {
      await resendOTP(otpEmail);
    } catch (err) {
      throw new Error(err?.message || "Failed to resend OTP.");
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    const { email, password } = form.signIn;

    if (!email.trim() || !password.trim()) {
      setSignInMsg({ msg: "Email and password are required.", error: true });
      return;
    }

    // Immediate feedback to user
    setIsLoggingIn(true);

    try {
      // Try Admin Login first
      const adminRes = await adminLogin({ email, password });

      if (adminRes.admin && adminRes.token) {
        const adminInfo = {
          fullName: adminRes.admin.fullName || adminRes.admin.name || email,
          email: adminRes.admin.email || email,
          token: adminRes.token,
          role: adminRes.admin.role,
          permissions: adminRes.admin.permissions
        };

        localStorage.setItem("currentUser", JSON.stringify(adminInfo));
        localStorage.setItem("currentAdmin", JSON.stringify(adminInfo));
        setCurrentUser(adminInfo);
        setSignInMsg({
          msg: "Admin login successful! Redirecting to dashboard...",
          error: false,
        });

        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess({
              ...adminInfo,
              favorites: [],
              cart: [],
            });
          }
        }, 1500);

        setIsLoggingIn(false);
        return;
      }
    } catch (adminErr) {
      // If admin login fails, check if it was a specific admin error or just "not an admin"
      const errorMessage = adminErr?.message || "";

      // Critical session errors should stop here
      if (errorMessage.includes("logged in from another device") ||
        errorMessage.includes("Session expired") ||
        errorMessage.includes("no active session")) {
        setSignInMsg({
          msg: errorMessage,
          error: true
        });
        setIsLoggingIn(false);
        return;
      }

      // Proceed to User Login if it wasn't a successful admin login
      try {
        const res = await signInUser({ email, password });

        if (!res.success) {
          let errorMsg = res.message || "Login failed. Please try again.";
          if (res.type === "email_not_found") {
            errorMsg = "This email isn't registered yet. Please create an account to continue.";
          } else if (res.type === "wrong_password") {
            errorMsg = "Incorrect password. Please try again.";
          } else if (res.type === "account_inactive") {
            errorMsg = "Your account has been deactivated. Please contact support for assistance.";
          } else if (res.type === "account_suspended") {
            errorMsg = "Your account has been suspended. Please contact support for assistance.";
          }
          setSignInMsg({ msg: errorMsg, error: true });
          setIsLoggingIn(false);
          return;
        }

        if (res.token) {
          setAuthToken(res.token);
        }

        const userInfo = {
          fullName: res.user?.fullName || email,
          email: res.user?.email || email,
          token: res.token,
          role: res.user?.role || "customer",
        };

        setCurrentUser(userInfo);
        setSignInMsg({
          msg: "Login successful! Welcome back.",
          error: false,
        });

        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess({
              ...userInfo,
              favorites: res.favorites || [],
              cart: res.cart || [],
            });
          }
        }, 2000);

        setIsLoggingIn(false);
      } catch (userErr) {
        const errorMessage = userErr?.message || "";
        let message = "Unable to sign in. Please check your credentials and try again.";

        if (errorMessage.includes("deactivated")) {
          message = "Your account has been deactivated. Please contact support for assistance.";
        } else if (errorMessage.includes("suspended")) {
          message = "Your account has been suspended. Please contact support for assistance.";
        } else if (errorMessage.includes("sign up first") || errorMessage.includes("isn't registered")) {
          message = "This email isn't registered. Please sign up to create an account.";
        } else if (errorMessage.includes("Invalid credentials") || errorMessage.includes("password")) {
          message = "Incorrect password. Please try again.";
        } else if (errorMessage) {
          message = errorMessage;
        }

        setSignInMsg({ msg: message, error: true });
        setIsLoggingIn(false);
      }
    }
  };

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <div className="fixed inset-0 flex flex-col xl:flex-row items-center justify-center gap-2 sm:gap-4 lg:gap-6 bg-gradient-to-br from-slate-50 via-primary-50 to-slate-100 p-2 xs:p-3 sm:p-4 lg:p-6 3xl:p-12 overflow-hidden w-full h-full">
        <motion.div
          className="hidden xl:flex flex-shrink-0 items-center justify-center rounded-3xl p-2 xl:p-4 max-w-[30vw] 3xl:max-w-[400px]"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.img
            src={sideImage}
            alt="WELCOME TO VIKOSHIYA"
            className="w-[75%] max-w-[280px] xl:max-w-[350px] h-auto object-contain rounded-[2rem] shadow-2xl"
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300 }}
          />
        </motion.div>

        <motion.div
          className="relative w-full min-w-[230px] max-w-[100%] xs:max-w-[calc(100%-1rem)] sm:max-w-[550px] md:max-w-[650px] lg:max-w-[800px] xl:max-w-[950px] 2xl:max-w-[1200px] 3xl:max-w-[1400px] min-h-[400px] h-[min(100dvh,700px)] sm:h-[min(90dvh,650px)] lg:h-[min(90dvh,600px)] 2xl:h-[min(90dvh,750px)] 3xl:h-[min(90dvh,850px)] bg-white rounded-2xl sm:rounded-3xl lg:rounded-5xl shadow-2xl overflow-hidden flex items-center justify-center flex-shrink w-full"
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.button
            type="button"
            onClick={() => window.history.back()}
            className="absolute top-4 left-4 sm:top-12 sm:left-12 z-50 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-white/90 hover:bg-white border border-slate-200 text-slate-700 hover:text-slate-900 transition-all shadow-md hover:shadow-lg"
            aria-label="Go back"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <ArrowLeft size={16} className="sm:w-5 sm:h-5" />
          </motion.button>

          <div className="md:hidden absolute inset-0">
            <div
              className={`absolute inset-0 bg-gradient-to-br from-slate-50 to-primary-50 transition-transform duration-700 ease-in-out ${active ? "translate-x-0" : "translate-x-full"
                }`}
            />
            <div
              className={`absolute inset-0 bg-gradient-to-br from-slate-50 to-primary-50 transition-transform duration-700 ease-in-out ${active ? "-translate-x-full" : "translate-x-0"
                }`}
            />
          </div>

          {/* Sign In Form */}
          <motion.div
            className="absolute top-0 left-0 w-full md:w-1/2 h-full min-h-0 flex flex-col items-center justify-center p-2 xxs:p-4 xs:p-5 mob-l:p-6 lg:p-6 3xl:p-16 z-10 overflow-x-hidden overflow-y-auto no-scrollbar pb-20 md:pb-6 pt-16 sm:pt-4 max-w-[100vw]"
            initial={false}
            animate={{
              x: active ? (isMobile ? "-100%" : "100%") : "0%",
              opacity: active ? 0 : 1,
              pointerEvents: active ? "none" : "auto"
            }}
            transition={{ type: "spring", damping: 25, stiffness: 120 }}
          >
            <div className="w-full max-w-none sm:max-w-xs md:max-w-xs lg:max-w-xs xl:max-w-sm 2xl:max-w-md 3xl:max-w-lg py-2 xxs:py-3 xs:py-4 flex flex-col items-center">
              <form className="w-full" onSubmit={handleSignIn}>
                <h4 className="text-lg xxs:text-xl xs:text-2xl 3xl:text-4xl font-bold text-slate-800 text-center mb-2 xs:mb-3 lg:mb-4 3xl:mb-10">
                  Sign In
                </h4>

                <div className="flex justify-center w-full mb-1 xs:mb-2 scale-[0.80] xxs:scale-90 xs:scale-100 origin-center transition-transform">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    theme="outline"
                    size="large"
                    width="250"
                    text="signin_with"
                    shape="pill"
                  />
                </div>

                <p className="text-[10px] xxs:text-xs 3xl:text-base text-slate-500 text-center mb-2 lg:mb-3 3xl:mb-8">
                  or use email/mobile & password
                </p>

                <div className="space-y-2 xs:space-y-3 lg:space-y-3 3xl:space-y-6 w-full">
                  <input
                    type="text"
                    name="email"
                    placeholder="Email or Mobile Number"
                    value={form.signIn.email}
                    onChange={handleSignInChange}
                    required
                    autoComplete="username"
                    ref={signInEmailRef}
                    disabled={isLoggingIn}
                    className="w-full px-2 py-2 2xl:py-2.5 3xl:py-4 text-sm 3xl:text-xl border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed max-w-[300px] mx-auto block"
                  />


                  <div className="relative w-full max-w-[300px] mx-auto">
                    <input
                      type={showSignInPwd ? "text" : "password"}
                      name="password"
                      placeholder="Password"
                      value={form.signIn.password}
                      onChange={handleSignInChange}
                      required
                      autoComplete="current-password"
                      ref={signInPwdRef}
                      disabled={isLoggingIn}
                      className="w-full px-2 py-2 2xl:py-2.5 3xl:py-4 pr-10 text-sm 3xl:text-xl border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPwd((v) => !v)}
                      disabled={isLoggingIn}
                      className="absolute right-2 xs:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
                    >
                      {showSignInPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  <div className="flex justify-end items-center w-full max-w-[300px] mx-auto">
                    <motion.button
                      type="button"
                      onClick={() => setIsForgotOpen(true)}
                      className="block text-xs xs:text-sm 3xl:text-lg text-primary-600 hover:text-primary-700 text-right transition-colors"
                      whileHover={{ x: -5 }}
                    >
                      Forgot password?
                    </motion.button>
                  </div>

                  <AnimatePresence mode="wait">
                    {signInMsg.msg && (
                      <motion.div
                        key="signin-msg"
                        className={`w-full max-w-[300px] mx-auto p-2 rounded-lg text-xs xs:text-sm text-center break-words ${signInMsg.error
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-green-50 text-green-700 border border-green-200"
                          }`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        aria-live="polite"
                      >
                        {signInMsg.msg}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 xs:py-3 3xl:py-5 text-sm xs:text-base 3xl:text-xl rounded-lg transition-all duration-300 shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center max-w-[300px] mx-auto block"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {isLoggingIn ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Signing In...
                      </>
                    ) : (
                      'Sign In'
                    )}
                  </motion.button>
                </div>
              </form>
            </div>
          </motion.div>

          {/* Sign Up Form */}
          <motion.div
            className="absolute top-0 right-0 w-full md:w-1/2 h-full min-h-0 flex flex-col items-center justify-center p-2 xxs:p-4 xs:p-5 mob-l:p-6 lg:p-6 3xl:p-16 z-10 overflow-x-hidden overflow-y-auto no-scrollbar pb-20 md:pb-6 pt-16 sm:pt-4 max-w-[100vw]"
            initial={false}
            animate={{
              x: active ? "0%" : (isMobile ? "100%" : "-100%"),
              opacity: active ? 1 : 0,
              pointerEvents: active ? "auto" : "none"
            }}
            transition={{ type: "spring", damping: 25, stiffness: 120 }}
          >
            <div className="w-full max-w-none sm:max-w-xs md:max-w-xs lg:max-w-xs xl:max-w-sm 2xl:max-w-md 3xl:max-w-lg py-2 xxs:py-3 xs:py-4 flex flex-col items-center">
              <form className="w-full" onSubmit={handleSignUp}>
                <h4 className="text-lg xxs:text-xl xs:text-2xl 3xl:text-4xl font-bold text-slate-800 text-center mb-2 xs:mb-3 lg:mb-4 3xl:mb-10">
                  Create Account
                </h4>

                <div className="flex justify-center w-full mb-1 xs:mb-2 scale-[0.80] xxs:scale-90 xs:scale-100 origin-center transition-transform">
                  <GoogleLogin
                    onSuccess={handleGoogleSignUpSuccess}
                    onError={handleGoogleSignUpError}
                    theme="outline"
                    size="large"
                    width="250"
                    text="signup_with"
                    shape="pill"
                  />
                </div>

                <p className="text-[10px] xxs:text-xs 3xl:text-base text-slate-500 text-center mb-2 lg:mb-3 3xl:mb-8">
                  or register with
                </p>

                {/* Registration Method Toggle */}
                <div className="flex p-0.5 bg-slate-100 rounded-lg mb-2 xs:mb-3 w-full max-w-[300px] mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSignupMethod('email');
                      setSignUpMsg({ msg: "", error: false });
                    }}
                    className={`flex-1 flex items-center justify-center py-1.5 xs:py-2 text-xs font-semibold rounded-md transition-all ${signupMethod === 'email'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                      }`}
                  >
                    <Mail size={14} className="mr-1.5" />
                    Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSignupMethod('mobile');
                      setSignUpMsg({ msg: "", error: false });
                    }}
                    className={`flex-1 flex items-center justify-center py-1.5 xs:py-2 text-xs font-semibold rounded-md transition-all ${signupMethod === 'mobile'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                      }`}
                  >
                    <Smartphone size={14} className="mr-1.5" />
                    Mobile
                  </button>
                </div>

                <div className="space-y-1 xs:space-y-3 lg:space-y-3 3xl:space-y-6 w-full">
                  <input
                    type="text"
                    name="name"
                    placeholder="Full Name"
                    value={form.signUp.name}
                    onChange={handleSignUpChange}
                    required
                    className="w-full px-2 py-2 2xl:py-2 3xl:py-4 text-sm 2xl:text-base 3xl:text-xl border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all max-w-[300px] mx-auto block"
                  />

                  {signupMethod === 'email' ? (
                    <>
                      <input
                        type="email"
                        name="email"
                        placeholder="Email Address *"
                        value={form.signUp.email}
                        onChange={handleSignUpChange}
                        required
                        className="w-full px-2 py-2 2xl:py-2 3xl:py-4 text-sm 2xl:text-base border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all max-w-[300px] mx-auto block"
                      />
                      <input
                        type="tel"
                        name="mobile"
                        placeholder="Mobile Number (Optional)"
                        value={form.signUp.mobile}
                        onChange={handleSignUpChange}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        className="w-full px-2 py-2 2xl:py-2 3xl:py-4 text-sm 2xl:text-base border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all max-w-[300px] mx-auto block"
                      />
                    </>
                  ) : (
                    <>
                      <input
                        type="tel"
                        name="mobile"
                        placeholder="Mobile Number *"
                        value={form.signUp.mobile}
                        onChange={handleSignUpChange}
                        required
                        maxLength={10}
                        pattern="[0-9]{10}"
                        className="w-full px-2 py-2 2xl:py-2 3xl:py-4 text-sm 2xl:text-base border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all max-w-[300px] mx-auto block"
                      />
                      <input
                        type="email"
                        name="email"
                        placeholder="Email Address (Optional)"
                        value={form.signUp.email}
                        onChange={handleSignUpChange}
                        className="w-full px-2 py-2 2xl:py-2 3xl:py-4 text-sm 2xl:text-base border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all max-w-[300px] mx-auto block"
                      />
                    </>
                  )}

                  <div className="relative w-full max-w-[300px] mx-auto">
                    <input
                      type={showSignUpPwd ? "text" : "password"}
                      name="password"
                      placeholder="Password"
                      value={form.signUp.password}
                      onChange={handleSignUpChange}
                      onFocus={() => {
                        setSignUpPwdFocused(true);
                        setShowSignUpChecklist(true);
                      }}
                      onBlur={() => {
                        setSignUpPwdFocused(false);
                        setTimeout(() => setShowSignUpChecklist(false), 150);
                      }}
                      required
                      ref={signUpPwdRef}
                      className="w-full px-2 py-2 2xl:py-2 3xl:py-4 pr-10 text-sm 2xl:text-base 3xl:text-xl border border-slate-300 rounded-lg focus:outline-none focus:border focus:border-primary-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPwd((v) => !v)}
                      className="absolute right-2 xs:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showSignUpPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                    {showSignUpChecklist &&
                      (signUpPwdFocused ||
                        (form.signUp.password || "").length > 0) &&
                      !areAllPasswordRulesOk(form.signUp.password) && (
                        <div
                          className="absolute top-full left-0 mt-2 w-full bg-white border border-slate-200 rounded-lg shadow-lg p-2.5 sm:p-3 z-20"
                          role="dialog"
                          aria-live="polite"
                        >
                          <div className="text-xs font-semibold text-slate-700 mb-1">
                            Password must contain:
                          </div>
                          <ul className="space-y-1">
                            {getUnmetPasswordRules(form.signUp.password).map(
                              (r) => (
                                <li
                                  key={r.id}
                                  className="text-[10px] text-slate-600 flex items-start"
                                >
                                  <span className="text-red-500 mr-1.5">•</span>
                                  <span>{r.label}</span>
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                  </div>

                  <div className="flex items-start justify-start gap-2 sm:gap-2.5 w-full max-w-[300px] mx-auto">
                    <input
                      type="checkbox"
                      id="signup-terms"
                      name="terms"
                      checked={form.signUp.terms}
                      onChange={handleSignUpChange}
                      required
                      className="mt-0.5 sm:mt-0 w-3 h-3 xs:w-3.5 xs:h-3.5 md:w-3.5 md:h-3.5 text-primary-600 border-slate-300 rounded focus:ring-1 focus:ring-primary-500 cursor-pointer flex-shrink-0"
                    />

                    <label
                      htmlFor="signup-terms"
                      className="text-[9px] xxs:text-[10px] xs:text-xs text-slate-600 cursor-pointer leading-tight flex-1"
                    >
                      I accept the{" "}
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          window.location.hash = "terms";
                          window.scrollTo(0, 0);
                        }}
                        className="text-primary-500 underline cursor-pointer hover:text-primary-600 transition-colors"
                      >
                        Terms of Service
                      </span>{" "}
                      and{" "}
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          window.location.hash = "privacy";
                          window.scrollTo(0, 0);
                        }}
                        className="text-primary-500 underline cursor-pointer hover:text-primary-600 transition-colors"
                      >
                        Privacy Policy
                      </span>.
                    </label>

                  </div>


                  <AnimatePresence mode="wait">
                    {signUpMsg.msg && (
                      <motion.div
                        key="signup-msg"
                        className={`w-full max-w-[300px] mx-auto p-2 rounded-lg text-xs xs:text-sm text-center break-words ${signUpMsg.error
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-green-50 text-green-700 border border-green-200"
                          }`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        aria-live="polite"
                      >
                        {signUpMsg.msg}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="submit"
                    disabled={isSigningUp}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 xs:py-3 2xl:py-3 3xl:py-5 text-sm xs:text-base 2xl:text-lg 3xl:text-xl rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center max-w-[300px] mx-auto block"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {isSigningUp ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Sending OTP...
                      </>
                    ) : (
                      signupMethod === 'email' ? 'Sign Up with Email' : 'Sign Up with Mobile'
                    )}
                  </motion.button>
                </div>
              </form>
            </div>
          </motion.div>

          <motion.div
            className="hidden md:block absolute top-0 h-full w-1/2 z-20"
            animate={{ left: active ? "0%" : "50%" }}
            transition={{ type: "spring", damping: 25, stiffness: 120 }}
          >
            <div className="relative w-full h-full bg-gradient-to-br from-primary-600 to-primary-800 overflow-hidden rounded-5xl">
              <AnimatePresence initial={false}>
                {active ? (
                  <motion.div
                    key="welcome-back"
                    className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 lg:p-12 3xl:p-24"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 120 }}
                  >
                    <h3 className="text-xl lg:text-xl 3xl:text-4xl font-bold mb-3 lg:mb-4 3xl:mb-8 text-center">
                      Hello Again!
                    </h3>
                    <p className="text-center text-primary-100 mb-6 lg:mb-8 3xl:mb-12 max-w-xs 3xl:max-w-md leading-relaxed text-sm lg:text-base 3xl:text-xl px-4">
                      Please sign in to pick up where you left off.
                    </p>
                    <motion.button
                      type="button"
                      onClick={() => setActive(false)}
                      className="px-8 lg:px-12 py-2.5 lg:py-3 3xl:py-5 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-primary-600 transition-all duration-300 text-sm lg:text-base 3xl:text-xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Sign In
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="new-here"
                    className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 lg:p-12 3xl:p-24"
                    initial={{ x: "-100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "-100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 120 }}
                  >
                    <h3 className="text-xl lg:text-xl 3xl:text-4xl font-bold mb-3 lg:mb-4 3xl:mb-8 text-center">
                      Hi There! New Here?
                    </h3>
                    <p className="text-center text-primary-100 mb-6 lg:mb-8 3xl:mb-12 max-w-xs 3xl:max-w-md leading-relaxed text-sm lg:text-base 3xl:text-xl px-4">
                      Create an account to get started.
                    </p>
                    <motion.button
                      type="button"
                      onClick={() => setActive(true)}
                      className="px-8 lg:px-12 py-2.5 lg:py-3 3xl:py-5 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-primary-600 transition-all duration-300 text-sm lg:text-base 3xl:text-xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Sign Up
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <div className="md:hidden absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-slate-100 p-3 pb-4 flex justify-center gap-3 sm:gap-4 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <button
              type="button"
              onClick={() => setActive(false)}
              className={`flex-1 max-w-[140px] py-2 text-sm rounded-xl font-semibold transition-all duration-300 ${!active
                ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setActive(true)}
              className={`flex-1 max-w-[140px] py-2 text-sm rounded-xl font-semibold transition-all duration-300 ${active
                ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
            >
              Sign Up
            </button>
          </div>
        </motion.div>

        {/* Email OTP Modal */}
        <OTPModal
          isOpen={showOTPModal}
          onClose={() => {
            if (!isVerifying) {
              setShowOTPModal(false);
              // Only clear data if email is NOT verified (user cancelled)
              if (!emailVerified) {
                setPendingSignUpData(null);
                pendingSignUpDataRef.current = null;
              }
            }
          }}
          onVerify={handleOTPVerify}
          email={otpEmail}
          onResendOTP={handleResendOTP}
          isVerifying={isVerifying}
        />

        {/* Mobile OTP Modal */}
        <MobileOTPModal
          isOpen={showMobileOTPModal}
          onClose={() => {
            setShowMobileOTPModal(false);
            if (!isVerifyingMobile) {
              if (!emailVerified) {
                setPendingSignUpData(null);
                pendingSignUpDataRef.current = null;
              }
            }
          }}
          onVerify={handleMobileOTPVerify}
          mobile={otpMobile}
          onResendOTP={handleResendMobileOTP}
          isVerifying={isVerifyingMobile}
        />

        <ForgotPasswordModal
          isOpen={isForgotOpen}
          onClose={() => setIsForgotOpen(false)}
        />

        <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none !important;
        }
        .no-scrollbar {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>
      </div>
    </GoogleOAuthProvider >
  );
};

export default LoginPage;