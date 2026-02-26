import React, { useState, useEffect, useRef } from "react";
import logo from "../assets/logo.png";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  FileText,
  ArrowUp,
  Home,
  User,
  Image,
  Tag,
  MessageSquare,
  Building2
} from "lucide-react";
import NotificationButton from "../components/NotificationButton";

// ============================================
// Enhanced AdminLayout with Premium Design
// ============================================
const AdminLayout = ({
  currentPage,
  onNavigate,
  onLogout,
  currentUser,
  availablePages,
  userRoleDisplay,
  children
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false); // Default closed
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainContentRef = useRef(null);

  // All possible nav items with their icons
  const allNavItems = {
    home: { path: "home", label: "Home", icon: <Home size={20} /> },
    dashboard: { path: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={20} /> },
    orders: { path: "orders", label: "Orders", icon: <ShoppingCart size={20} /> },
    products: { path: "products", label: "Products", icon: <Package size={20} /> },
    discounts: { path: "discounts", label: "Discounts", icon: <Tag size={20} /> }, // Added discounts
    vendors: { path: "vendors", label: "Vendors", icon: <Building2 size={20} /> },
    users: { path: "users", label: "Users", icon: <Users size={20} /> },
    reports: { path: "reports", label: "Reports", icon: <BarChart3 size={20} /> },
    logs: { path: "logs", label: "Activity Logs", icon: <FileText size={20} /> },
    gallery: { path: "gallery", label: "Gallery", icon: <Image size={20} /> },
    customers: { path: "customers", label: "Customers", icon: <User size={20} /> },
    reviews: { path: "reviews", label: "Reviews", icon: <MessageSquare size={20} /> },
  };

  const navItems = (availablePages || []).map(page => allNavItems[page.id]).filter(Boolean);

  // ============================================
  // SCROLL TO TOP HANDLER
  // ============================================
  const scrollToTop = (behavior = 'smooth') => {
    try {
      if (mainContentRef.current) {
        mainContentRef.current.scrollTo({
          top: 0,
          left: 0,
          behavior: behavior
        });

        mainContentRef.current.scrollIntoView({
          behavior: behavior,
          block: 'start'
        });
      }

      window.scrollTo({
        top: 0,
        left: 0,
        behavior: behavior
      });
    } catch (error) {
      if (mainContentRef.current) {
        mainContentRef.current.scrollTop = 0;
      }
      window.scrollTo(0, 0);
    }
  };

  // ============================================
  // NAVIGATION HANDLER WITH SCROLL
  // ============================================
  const handleNavigation = (path) => {
    onNavigate(path);

    // Close sidebar only on mobile view
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }

    setTimeout(() => {
      scrollToTop('smooth');
    }, 100);
  };

  // ============================================
  // DETECT SCROLL POSITION FOR "BACK TO TOP" BUTTON
  // ============================================
  useEffect(() => {
    const handleScroll = () => {
      if (mainContentRef.current) {
        const scrolled = mainContentRef.current.scrollTop > 300;
        setShowScrollTop(scrolled);
      }
    };

    const contentElement = mainContentRef.current;
    if (contentElement) {
      contentElement.addEventListener('scroll', handleScroll);
      return () => contentElement.removeEventListener('scroll', handleScroll);
    }
  }, []);

  // ============================================
  // AUTO-SCROLL ON PAGE CHANGE
  // ============================================
  useEffect(() => {
    scrollToTop('smooth');
  }, [currentPage]);

  // ============================================
  // SET DEFAULT SIDEBAR STATE BASED ON SCREEN SIZE
  // ============================================
  // ============================================
  // SET DEFAULT SIDEBAR STATE BASED ON SCREEN SIZE
  // ============================================
  // ============================================
  // SET DEFAULT SIDEBAR STATE BASED ON SCREEN SIZE
  // ============================================
  useEffect(() => {
    // Open on large screens by default
    if (window.innerWidth >= 1280) {
      setSidebarOpen(true);
    }
  }, []);

  return (
    <div className="flex h-screen text-primary-600 overflow-hidden">
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 lg:hidden transition-opacity duration-300 ${sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar - Premium Dark Theme */}
      <aside
        className={`
          fixed inset-y-0 left-0 w-64 max-w-[85vw] bg-primary-900 text-white z-50
          transform transition-transform duration-300 ease-in-out shadow-2xl flex flex-col h-full border-r border-white/10
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex h-20 items-center justify-between px-6 border-b border-white/10 shrink-0 bg-primary-900/50">
          <div className="flex flex-col">
            <h2 className="text-xl font-bold tracking-wide bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent capitalize">
              {['vendor', 'staff'].includes(currentUser?.role) ? `${currentUser.role} Panel` : 'Admin Panel'}
            </h2>
            {userRoleDisplay && (
              <span className="text-xs text-primary-400 mt-1 font-medium tracking-wider uppercase">{userRoleDisplay}</span>
            )}
          </div>
          <button
            className="text-slate-400 hover:text-white transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        {/* Navigation - Flexible height with scroll */}
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1.5 no-scrollbar">
          <button
            onClick={() => handleNavigation("home")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-left text-sm font-medium group ${currentPage === "home"
              ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30"
              : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
          >
            <Home size={20} className={currentPage === "home" ? "animate-pulse" : "group-hover:scale-110 transition-transform"} />
            <span>Home</span>
          </button>

          {navItems.length > 0 ? (
            navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-left text-sm font-medium group ${currentPage === item.path
                  ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30 translate-x-1"
                  : "text-slate-400 hover:bg-white/5 hover:text-white hover:translate-x-1"
                  }`}
              >
                <div className={currentPage === item.path ? "text-white" : "text-slate-400 group-hover:text-white"}>
                  {React.cloneElement(item.icon, {
                    size: 20,
                    className: currentPage === item.path ? "animate-bounce-slow" : "group-hover:scale-110 transition-transform"
                  })}
                </div>
                <span>{item.label}</span>
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-sm text-slate-500 italic">
              No pages available
            </div>
          )}
        </nav>

        {/* Footer Section (User Info + Logout) */}
        <div className="p-4 border-t border-white/10 bg-primary-900/90 shrink-0 mt-auto backdrop-blur-sm">
          {/* User Info */}
          <div className="flex items-center space-x-3 mb-4 px-2 p-2 rounded-xl bg-primary-800/50 border border-primary-700/50">
            <div className="w-8 h-8 flex justify-center items-center rounded-full border-2 border-primary-500/50 bg-slate-700 shrink-0 shadow-sm relative overflow-hidden">
              {currentUser?.fullName ? (
                <span className="text-primary-200 font-bold text-lg">{currentUser.fullName.charAt(0)}</span>
              ) : (
                <img
                  src={logo}
                  alt="User"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {currentUser?.fullName || "Admin"}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {currentUser?.email || ""}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/20 hover:border-red-500 px-4 py-2.5 rounded-xl transition-all duration-300 shadow-sm group"
          >
            <LogOut size={10} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`
          flex-1 flex flex-col min-w-0 overflow-hidden transition-all duration-300 ease-in-out
          ${sidebarOpen ? "lg:pl-64" : ""}
        `}
      >
        {/* Glassmorphic Header */}
        <header className="h-20 flex items-center justify-between bg-white/80 backdrop-blur-xl px-6 md:px-8 border-b border-gray-200/50 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center space-x-4">
            {!sidebarOpen && (
              <button
                className="text-slate-500 hover:text-primary-600 transition-colors p-2 rounded-xl hover:bg-primary-50"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={24} className="md:w-7 md:h-7" />
              </button>
            )}

            <div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-800 hidden sm:block tracking-tight">
                Welcome, <span className="text-primary-600">{currentUser?.fullName?.split(' ')[0] || "Admin"}</span>
              </h1>
              <h1 className="text-lg font-bold text-slate-800 sm:hidden capitalize">
                {currentUser?.role || 'Admin'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="mr-1 md:mr-0">
              <NotificationButton />
            </div>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold text-slate-800">VIKOSHIYA</p>
                <p className="text-xs text-slate-500 capitalize">{currentUser?.role === 'vendor' ? 'Vendor' : (currentUser?.role === 'staff' ? 'Staff' : 'Admin')} Portal</p>
              </div>
              <img
                src={logo}
                alt="Vikoshiya"
                className="w-10 h-10 rounded-full border-2 border-white shadow-md bg-white p-0.5 object-contain"
              />
            </div>
          </div>
        </header>

        {/* Page Content with Scroll Reference */}
        <main
          ref={mainContentRef}
          className="flex-1 overflow-y-auto p-4 md:p-8 text-primary-600 relative scroll-smooth"
        >
          {children}
        </main>

        {/* Floating "BACK TO TOP" Button */}
        <button
          onClick={() => scrollToTop('smooth')}
          className={`fixed bottom-4 right-4 md:bottom-8 md:right-8 z-30 bg-primary-600 hover:bg-primary-500 text-white p-3 md:p-4 rounded-full shadow-lg shadow-primary-600/30 transition-all duration-500 hover:scale-110 active:scale-95 flex items-center justify-center transform ${showScrollTop ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
            }`}
          aria-label="Scroll to top"
        >
          <ArrowUp size={24} />
        </button>
      </div>
    </div >
  );
};

export default AdminLayout;