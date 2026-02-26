import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const PrivacyPolicy = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <motion.div
        className="bg-white shadow-sm border-b"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={onBack}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors text-sm md:text-base"
            >
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 mr-2" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <h1 className="text-lg font-semibold text-gray-900 text-center flex-1">
              Privacy Policy
            </h1>
          </div>
        </div>
      </motion.div>

      {/* Content - Fully Justified */}
      <motion.div
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8 text-justify"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <div className="bg-white rounded-lg shadow-sm p-6 md:p-8 text-justify">

          <motion.h1
            className="text-3xl font-bold text-gray-900 mb-6"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            Privacy Policy
          </motion.h1>
          <motion.p
            className="text-sm text-gray-600 mb-8 text-justify"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Last updated: September 25, 2025
          </motion.p>

          <div className="space-y-8 text-justify">

            {/* 1. Introduction */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                Vikoshiya Technologies (“we”, “our”, or “us”) is committed to
                protecting your privacy. This Privacy Policy explains how we
                collect, use, store, and safeguard your personal information when
                you visit our website or use our services. By accessing our
                platform, you agree to the practices described in this policy.
              </p>
            </motion.section>

            {/* 2. Information We Collect */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">2. Information We Collect</h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                We may collect the following types of information:
              </p>

              <h3 className="text-lg font-medium text-gray-900 mb-3">Personal Information</h3>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4 text-justify">
                <li>Name, email address, and phone number</li>
                <li>Billing and shipping address</li>
                <li>Payment details (processed securely through third-party gateways)</li>
                <li>Account login information</li>
              </ul>

              <h3 className="text-lg font-medium text-gray-900 mb-3">Usage Information</h3>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4 text-justify">
                <li>Pages visited and actions performed on the website</li>
                <li>Time spent on pages and interaction patterns</li>
                <li>Search queries and product views</li>
                <li>Technical details such as IP address, browser type, and device type</li>
              </ul>

              <h3 className="text-lg font-medium text-gray-900 mb-3">Cookies & Tracking Technologies</h3>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Cookies to save your preferences</li>
                <li>Session cookies for website functionality</li>
                <li>Analytics cookies to improve site performance</li>
                <li>Marketing cookies to show relevant ads</li>
              </ul>
            </motion.section>

            {/* 3. How We Use Your Information */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">3. How We Use Your Information</h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                We use your information to:
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Process and fulfil your orders</li>
                <li>Provide customer support</li>
                <li>Send order updates and service notifications</li>
                <li>Improve our website and product offerings</li>
                <li>Personalize your shopping experience</li>
                <li>Prevent fraud and ensure security</li>
                <li>Comply with legal obligations</li>
              </ul>
            </motion.section>

            {/* 4. Sharing of Information */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">4. Information Sharing</h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                We do not sell or rent your personal information. However, we may
                share your data with:
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li><strong>Service providers:</strong> To operate our website and process data</li>
                <li><strong>Payment gateways:</strong> To securely process transactions</li>
                <li><strong>Shipping partners:</strong> To deliver your orders</li>
                <li><strong>Legal authorities:</strong> When required by law</li>
              </ul>
            </motion.section>

            {/* 5. Data Security */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Data Security</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                We follow industry-standard security measures, including SSL
                encryption, restricted access systems, regular security reviews,
                and secure payment processing through certified providers.
              </p>
            </motion.section>

            {/* 6. Your Rights */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Your Rights</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                You may request access to your data, correct inaccuracies, delete
                your information (where legally permitted), or opt out of
                marketing messages. You may also request a machine-readable copy
                of your data.
              </p>
            </motion.section>

            {/* 7. Cookies Policy */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">7. Cookies Policy</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                Cookies help improve your browsing experience by remembering your
                preferences and analyzing website usage. You may disable cookies
                through your browser, but some features may not function
                properly.
              </p>
            </motion.section>

            {/* 8. Data Retention */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">8. Data Retention</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                We retain your information only as long as necessary for
                operational, legal, and security purposes. Account-related data
                may be stored for a reasonable period even after account
                deletion.
              </p>
            </motion.section>

            {/* 9. Third-Party Links */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">9. Third-Party Links</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                Our website may contain external links. We are not responsible
                for the content or privacy practices of third-party websites.
              </p>
            </motion.section>

            {/* 10. Children's Privacy */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">10. Children's Privacy</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                Our services are not intended for children under 13. We do not
                knowingly collect information from minors.
              </p>
            </motion.section>

            {/* 11. Changes */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">11. Changes to This Policy</h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                We may update this Privacy Policy periodically. Updates will be
                posted on this page, and continued use of our website indicates
                acceptance of the revised policy.
              </p>
            </motion.section>

            {/* CONTACT INFORMATION */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">12. Contact Us</h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                For questions or concerns regarding this Privacy Policy, please contact us:
              </p>

              <div className="bg-gray-50 p-4 rounded-lg text-left space-y-1.5">
                <p className="text-gray-700"><strong>Email:</strong> privacy@vikoshiya.com</p>
                <p className="text-gray-700"><strong>Support:</strong> support@vikoshiya.com</p>
                <p className="text-gray-700"><strong>Phone:</strong> +91 1234567890</p>
                <p className="text-gray-700"><strong>Address:</strong> Virudhunagar, Tamil Nadu, India</p>
              </div>
            </motion.section>

          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PrivacyPolicy;