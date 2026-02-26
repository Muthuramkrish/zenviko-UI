import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const TermsOfService = ({ onBack }) => {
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
          <div className="flex items-center justify-center h-16">
            <button
              onClick={onBack}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors text-sm md:text-base"
            >
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 mr-2" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <h1 className="text-lg font-semibold text-gray-900 text-center flex-1 truncate">
              Terms of Service
            </h1>
          </div>
        </div>
      </motion.div>

      {/* CONTENT - FULL JUSTIFY */}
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
            Terms of Service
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

            {/* Section 1 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                1. Acceptance of Terms
              </h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                By accessing and using the Vikoshiya Technologies website and services, you agree to be bound by the terms of this agreement...
              </p>
            </motion.section>

            {/* Section 2 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                2. Description of Service
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                Vikoshiya Technologies provides an online platform for purchasing electrical products...
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Product catalog browsing and search functionality</li>
                <li>Online ordering and payment processing</li>
                <li>Customer support and technical assistance</li>
                <li>Order tracking and delivery services</li>
                <li>Warranty and return management</li>
              </ul>
            </motion.section>

            {/* Section 3 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                3. User Account
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                To access certain features of our service, you may be required to create an account...
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Provide accurate and complete information</li>
                <li>Maintain security of your account</li>
                <li>Update account information promptly</li>
                <li>Accept responsibility for all account activities</li>
              </ul>
            </motion.section>

            {/* Section 4 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                4. Orders and Payment
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                When placing an order through our website:
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>All orders are subject to acceptance and availability</li>
                <li>Prices may change without notice</li>
                <li>Payment must be completed before processing</li>
                <li>We may refuse or cancel orders at our discretion</li>
              </ul>
            </motion.section>

            {/* Section 5 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                5. Shipping and Delivery
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                Delivery terms include:
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Delivery times are estimates only</li>
                <li>Risk of loss transfers upon delivery</li>
                <li>Costs calculated at checkout</li>
                <li>Delivery available within India</li>
              </ul>
            </motion.section>

            {/* Section 6 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                6. Returns and Refunds
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                Our return policy includes:
              </p>

              <ul className="list-disc pl-6 text-gray-700 space-y-2 text-justify">
                <li>Returns accepted within 30 days</li>
                <li>Products must be in original condition</li>
                <li>Refunds processed within 7–10 business days</li>
                <li>Return shipping costs apply unless item is defective</li>
              </ul>
            </motion.section>

            {/* Section 7 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                7. Product Warranties
              </h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                All products come with manufacturer warranties as listed in the product description...
              </p>
            </motion.section>

            {/* Section 8 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                8. Limitation of Liability
              </h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                Vikoshiya Technologies shall not be liable for any indirect or consequential damages...
              </p>
            </motion.section>

            {/* Section 9 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                9. Intellectual Property
              </h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                All content and features remain the exclusive property of Vikoshiya Technologies...
              </p>
            </motion.section>

            {/* Section 10 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                10. Modifications to Terms
              </h2>
              <p className="text-gray-700 leading-relaxed text-justify">
                We reserve the right to modify these terms at any time...
              </p>
            </motion.section>

            {/* Section 11 */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                11. Contact Information
              </h2>

              <p className="text-gray-700 leading-relaxed mb-4 text-justify">
                If you have any questions about these Terms of Service, please contact us:
              </p>

              {/* FIXED CONTACT INFO ALIGNMENT */}
              <div className="bg-gray-50 p-4 rounded-lg text-left space-y-1.5">
                <p className="text-gray-700">
                  <strong>Email:</strong> support@vikoshiya.com
                </p>
                <p className="text-gray-700">
                  <strong>Phone:</strong> +91 1234567890
                </p>
                <p className="text-gray-700">
                  <strong>Address:</strong> Virudhunagar, Tamil Nadu, India
                </p>
              </div>
            </motion.section>


          </div>

        </div>
      </motion.div>
    </div>
  );
};

export default TermsOfService;
