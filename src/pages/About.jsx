import React from 'react';
import { motion } from 'framer-motion';
import { Users, Award, Clock, Shield, Zap, Target, Eye, Heart } from 'lucide-react';

const About = () => {
  return (
    <div>
      {/* Hero Section */}
      <section
        className="relative h-[85vh] text-white overflow-hidden flex items-center"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/80 via-indigo-900/70 to-purple-900/80"></div>
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: '60px 60px'
          }}></div>
        </div>

        {/* Floating Elements (Adjusted position for smaller screens) */}
        <div className="absolute top-10 right-10 animate-bounce opacity-20 hidden sm:block">
          <Zap className="w-16 h-16 text-yellow-300" />
        </div>
        <div className="absolute bottom-20 left-10 animate-pulse opacity-10 hidden sm:block">
          <div className="w-24 h-24 rounded-full bg-gradient-to-r from-blue-400 to-purple-400" />
        </div>

        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative w-full">
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Icon size slightly reduced for very small screens */}
            <motion.div
              className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-yellow-400 rounded-full mb-6 sm:mb-8"
              whileHover={{ scale: 1.1, rotate: 10 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Users className="w-8 h-8 sm:w-10 sm:h-10 text-blue-900" />
            </motion.div>
            {/* Heading size adjusted to fit on 320px width without wrapping aggressively */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6">
              About <span className="text-yellow-400">VIKOSHIYA</span>
            </h1>
            {/* Paragraph size adjusted for optimal readability on small screens */}
            {/* NOTE: Hero text is often left or center-aligned for visual impact, but is set to justify as requested. */}
            <p className="text-base sm:text-xl text-blue-100 max-w-3xl mx-auto leading-relaxed text-justify">
              Your trusted partner in electrical solutions since inception. We're committed to
              powering your world with quality, safety, and innovation.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Company Story Section */}
      <section className="py-12 sm:py-20 bg-white">
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Ensure stacking order for mobile and proper spacing */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <motion.div
              className="order-2 lg:order-1"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">Our Story</h2>
              {/* ALIGNMENT CHANGE HERE: Removed 'text-center' which was not present, but added 'text-justify' to all paragraphs */}
              <div className="space-y-4 sm:space-y-6 text-gray-600 leading-relaxed text-sm sm:text-base">
                <p className="text-justify">
                  At Vikoshiya Technologies, we're more than just an IT company — we're part of a journey that started back in 2012.
                </p>
                <p className="text-justify">
                  It all began in Singapore, where we laid our foundation in the electrical and instrumentation field. Over the years, we've expanded into media (2015) and infrastructure (2016), and now, in 2025, we've stepped into the world of technology with a new chapter based in Virudhunagar, Tamil Nadu, India.
                </p>
                <p className="text-justify">
                  With over a decade of experience behind us, we understand what it takes to build something that lasts. Whether it's a circuit, a building, a brand, or a website — we believe in doing things with quality, care, and commitment.
                </p>
                <p className="text-justify">
                  Vikoshiya Technologies is a full-stack web solutions provider, offering modern IT services, design, and digital transformation. Alongside our core tech services, we also operate a specialized eCommerce platform vikoshiya india Shop, delivering handpicked tech and utility products to customers nationwide.
                </p>
                <p className="text-justify">
                  We're a small team with big values — honest work, lasting relationships, and smart solutions that actually work. If you're looking for a tech partner who's in it for the long run, we'd love to be part of your journey.
                </p>
              </div>
            </motion.div>
            <motion.div
              className="relative order-1 lg:order-2"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="rounded-xl sm:rounded-2xl overflow-hidden shadow-xl sm:shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80"
                  alt="Our workshop and team"
                  className="w-full h-64 sm:h-96 object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-12 sm:py-20 bg-gray-50">
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">Our Foundation</h2>
            <div className="w-24 h-1 bg-yellow-400 mx-auto"></div>
          </div>
          {/* Default grid-cols-1 ensures stacking on mobile */}
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.2 }}
          >
            {/* Mission */}
            <motion.div
              className="bg-white rounded-xl sm:rounded-3xl shadow-lg p-6 sm:p-8 text-center hover:shadow-2xl transition-all duration-500 hover:scale-[1.02] md:hover:scale-105 group border border-gray-100/50"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg">
                <Target className="w-7 h-7 sm:w-8 sm:h-8 text-blue-600 group-hover:animate-bounce" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Our Mission</h3>
              {/* ALIGNMENT CHANGE HERE: Replaced 'text-center' in the container's classes with 'text-justify' on the paragraph */}
              <p className="text-gray-600 leading-relaxed text-sm sm:text-base text-justify">
                To provide high-quality electrical products and exceptional service that
                empowers our customers to build safer, more efficient electrical systems
                for their homes and businesses.
              </p>
            </motion.div>
            {/* Vision */}
            <motion.div
              className="bg-white rounded-xl sm:rounded-3xl shadow-lg p-6 sm:p-8 text-center hover:shadow-2xl transition-all duration-500 hover:scale-[1.02] md:hover:scale-105 group border border-gray-100/50"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg">
                <Eye className="w-7 h-7 sm:w-8 sm:h-8 text-purple-600 group-hover:animate-bounce" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Our Vision</h3>
              {/* ALIGNMENT CHANGE HERE: Replaced 'text-center' in the container's classes with 'text-justify' on the paragraph */}
              <p className="text-gray-600 leading-relaxed text-sm sm:text-base text-justify">
                To become the most trusted electrical solutions provider in Tamil Nadu,
                known for innovation, reliability, and customer satisfaction in every
                interaction and product we deliver.
              </p>
            </motion.div>
            {/* Values */}
            <motion.div
              className="bg-white rounded-xl sm:rounded-3xl shadow-lg p-6 sm:p-8 text-center hover:shadow-2xl transition-all duration-500 hover:scale-[1.02] md:hover:scale-105 group border border-gray-100/50"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-r from-red-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg">
                <Heart className="w-7 h-7 sm:w-8 sm:h-8 text-red-600 group-hover:animate-bounce" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Our Values</h3>
              {/* ALIGNMENT CHANGE HERE: Replaced 'text-center' in the container's classes with 'text-justify' on the paragraph */}
              <p className="text-gray-600 leading-relaxed text-sm sm:text-base text-justify">
                Quality first, customer-centric approach, integrity in business,
                continuous innovation, and commitment to safety standards that
                protect lives and property.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-12 sm:py-20 bg-white">
        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-16">
            <motion.h2
              className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              Why Choose VIKOSHIYA?
            </motion.h2>
            <motion.p
              className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base text-justify"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              We're more than just an electrical supplier - we're your partners in creating safe,
              efficient, and reliable electrical solutions.
            </motion.p>
          </div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.15 }}
          >
            {[
              { icon: Shield, title: 'Quality Assurance', desc: 'Every product undergoes rigorous quality checks and meets international safety standards before reaching our customers.', color: 'from-blue-500 to-blue-600' },
              { icon: Users, title: 'Expert Support', desc: 'Our knowledgeable team provides technical guidance and support to help you make the right choices for your projects.', color: 'from-green-500 to-green-600' },
              { icon: Clock, title: 'Fast Service', desc: 'Quick order processing, fast delivery, and responsive customer service to keep your projects moving forward.', color: 'from-purple-500 to-purple-600' },
              { icon: Award, title: 'Trusted Brands', desc: 'We partner with leading manufacturers to offer authentic products with full warranty coverage and after-sales support.', color: 'from-orange-500 to-orange-600' }
            ].map((item, index) => (
              <motion.div
                key={index}
                className="text-center group"
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
              >
                <div className={`w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br ${item.color} rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg hover:shadow-2xl`}>
                  <item.icon className="w-8 h-8 sm:w-10 sm:h-10 text-white group-hover:animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 sm:mb-3">{item.title}</h3>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed text-justify">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-12 sm:py-16 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <motion.div
          className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6">Ready to Work with Us?</h2>
          {/* ALIGNMENT CHANGE HERE: Replaced 'text-center' with 'text-justify' */}
          <p className="text-base sm:text-xl text-blue-100 mb-6 sm:mb-8 max-w-2xl mx-auto text-justify">
            Experience the VIKOSHIYA difference. Let us help you find the perfect electrical solutions for your needs.
          </p>
          {/* Flex wrap ensures buttons stack on small screens */}
          <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
            <motion.a
              href="#home"
              className="px-6 py-3 sm:px-8 sm:py-4 bg-white text-blue-600 rounded-full font-bold text-sm sm:text-lg hover:shadow-2xl hover:scale-110 transition-all duration-500 group relative overflow-hidden"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="relative z-10">Browse Products</span>
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-blue-100/50 to-transparent"></div>
            </motion.a>
            <motion.a
              href="#contact"
              className="px-6 py-3 sm:px-8 sm:py-4 bg-white/20 backdrop-blur-sm text-white rounded-full font-bold text-sm sm:text-lg hover:bg-white/30 hover:scale-110 transition-all duration-500 border border-white/30 hover:shadow-2xl group relative overflow-hidden"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="relative z-10">Contact Us</span>
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
            </motion.a>
          </div>
        </motion.div>
      </section>
    </div>
  );
};

export default About;