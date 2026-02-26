import React, { useState } from "react";
import { Mail, Phone, MapPin, ChevronDown, ChevronUp } from "lucide-react";
import v1Logo from "../assets/v1.png";

const Footer = ({
  onHomeClick,
  onCategoriesClick,
  onFeaturedClick,
  onAboutClick,
  onContactClick,
  onHelpClick,
  onReturnsClick,
  onShippingClick,
  onTrackOrderClick,
  onWarrantyClick,
  onPrivacyPolicyClick,
  onTermsOfServiceClick
}) => {
  const [openSections, setOpenSections] = useState({
    quickLinks: false,
    customerService: false
  });

  const toggleSection = (section) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <footer className="bg-primary-700 text-white">
      <div className="max-w-7xl 2xl:max-w-8xl 3xl:max-w-[2500px] mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* GRID – Fully responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center mb-4">
              <img
                src={v1Logo}
                alt="Vikoshiya Technologies logo"
                className="h-12 sm:h-14 w-auto rounded bg-transparent drop-shadow-[0_0_12px_rgba(0,255,255,0.9)] hover:drop-shadow-[0_0_6px_rgba(0,255,255,0.6)] transition-all duration-300"
              />
            </div>
            <p className="text-primary-100 text-sm sm:text-base leading-relaxed">
              Vikoshiya – Your trusted destination for high-quality electrical
              products, built on reliability, safety, and innovation.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <div
              className="flex justify-between items-center cursor-pointer md:cursor-default"
              onClick={() => toggleSection('quickLinks')}
            >
              <h4 className="text-lg sm:text-xl font-semibold text-white">Quick Links</h4>
              {openSections.quickLinks ? (
                <ChevronUp className="w-5 h-5 text-white md:hidden" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white md:hidden" />
              )}
            </div>
            <ul className={`space-y-2 text-sm sm:text-base ${openSections.quickLinks ? 'block' : 'hidden'} md:block`}>
              <li><button onClick={onHomeClick} className="hover:text-white">Home</button></li>
              <li><button onClick={onCategoriesClick} className="hover:text-white">Shop by Category</button></li>
              <li><button onClick={onFeaturedClick} className="hover:text-white">Featured Products</button></li>
              <li><button onClick={onAboutClick} className="hover:text-white">About Us</button></li>
              <li><button onClick={onContactClick} className="hover:text-white">Contact</button></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div className="space-y-4">
            <div
              className="flex justify-between items-center cursor-pointer md:cursor-default"
              onClick={() => toggleSection('customerService')}
            >
              <h4 className="text-lg sm:text-xl font-semibold text-white">Customer Service</h4>
              {openSections.customerService ? (
                <ChevronUp className="w-5 h-5 text-white md:hidden" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white md:hidden" />
              )}
            </div>
            <ul className={`space-y-2 text-sm sm:text-base ${openSections.customerService ? 'block' : 'hidden'} md:block`}>
              <li><button onClick={onHelpClick} className="hover:text-white">Help Center</button></li>
              <li><button onClick={onReturnsClick} className="hover:text-white">Returns</button></li>
              <li><button onClick={onShippingClick} className="hover:text-white">Shipping Info</button></li>
              <li><button onClick={onTrackOrderClick} className="hover:text-white">Track Order</button></li>
              <li><button onClick={onWarrantyClick} className="hover:text-white">Warranty</button></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-lg sm:text-xl font-semibold text-white">Contact Us</h4>
            <div className="space-y-3 text-sm sm:text-base">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5" />
                <span className="text-primary-100">support@vikoshiya.com</span>
              </div>

              <div className="flex items-center space-x-2">
                <Phone className="w-5 h-5" />
                <span className="text-primary-100">+91 1234567890</span>
              </div>

              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5" />
                <span className="text-primary-100">Virudhunagar, Tamil Nadu, India</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        {/* Bottom Bar */}
        {/* Professional Bottom Bar */}
        <div className="border-t border-white/10 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-primary-200/80 text-xs sm:text-sm font-light tracking-wide text-center md:text-left">
              © 2026 <span className="font-semibold text-primary-100">VIKOSHIYA</span>. All rights reserved.
            </p>

            <div className="flex flex-wrap justify-center md:justify-end items-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium">
              <button
                onClick={onPrivacyPolicyClick}
                className="text-primary-200/80 hover:text-white transition-all duration-300 relative group"
              >
                <span>Privacy Policy</span>
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-primary-500/50 transition-all duration-300 group-hover:w-full"></span>
              </button>

              <span className="hidden sm:inline-block text-blue-500/50">•</span>

              <button
                onClick={onTermsOfServiceClick}
                className="text-primary-200/80 hover:text-white transition-all duration-300 relative group"
              >
                <span>Terms of Service</span>
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-primary-500/50 transition-all duration-300 group-hover:w-full"></span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
