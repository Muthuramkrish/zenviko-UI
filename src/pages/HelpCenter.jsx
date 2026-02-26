import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HelpCircle,
  Search,
  ChevronRight,
  ChevronDown,
  Phone,
  Mail,
  MessageCircle,
  X,
  Clock,
  Bookmark,
  BookmarkCheck,
  Zap,
  BookOpen,
  LifeBuoy,
  CheckCircle,
  Check,
  FileText,
  ArrowRight
} from 'lucide-react';

// Memoized ContactModal with Glassmorphism
const ContactModal = React.memo(({ selectedContact, closeContactModal }) => {
  if (!selectedContact) return null;

  const titleMap = {
    phone: { icon: Phone, color: 'green', bgColor: 'bg-green-50', textColor: 'text-green-600', text: 'Call Our Support', sub: 'Available Mon–Sat: 9AM – 9PM' },
    chat: { icon: MessageCircle, color: 'blue', bgColor: 'bg-blue-50', textColor: 'text-blue-600', text: 'Live Chat Support', sub: 'Connect with our support team instantly' },
    email: { icon: Mail, color: 'purple', bgColor: 'bg-purple-50', textColor: 'text-purple-600', text: 'Email Support', sub: "We'll respond within 24 hours" },
  };

  const contactData = titleMap[selectedContact] || {};
  const IconComponent = contactData.icon;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) closeContactModal();
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={handleOverlayClick}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="glass-panel w-full max-w-md p-8 relative rounded-2xl"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
        >
          <button
            onClick={closeContactModal}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-100 rounded-full"
          >
            <X size={20} />
          </button>

          <div className={`flex items-center justify-center w-20 h-20 ${contactData.bgColor || 'bg-slate-50'} rounded-full mx-auto mb-6 shadow-inner`}>
            <IconComponent size={32} className={contactData.textColor || 'text-slate-600'} />
          </div>

          <h3 className="text-2xl font-bold text-center text-slate-800 mb-2">{contactData.text}</h3>
          <p className="text-slate-500 text-center mb-8 font-medium">
            {contactData.sub}
          </p>

          {selectedContact === 'phone' && (
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-5 text-center border border-slate-200 transition-colors hover:border-primary-200 group">
                <p className="text-3xl font-bold text-slate-800 mb-1 group-hover:text-primary-700 transition-colors">1800-456-7890</p>
                <p className="text-xs font-bold text-green-600 uppercase tracking-wide">Consumer Line</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-5 text-center border border-slate-700 text-white shadow-lg">
                <p className="text-2xl font-bold text-white mb-1">1800-456-7891</p>
                <p className="text-xs font-bold text-primary-400 uppercase tracking-wide">Industrial / B2B Line</p>
              </div>
            </div>
          )}

          {selectedContact === 'chat' && (
            <>
              <div className="bg-blue-50/50 rounded-xl p-5 mb-6 border border-blue-100">
                <p className="font-bold text-blue-900 mb-3 text-sm uppercase tracking-wider">Instant support for:</p>
                <ul className="text-sm text-blue-800 space-y-3">
                  {[
                    'Technical compatibility checks',
                    'Order modifications (within 1hr)',
                    'Returns initiation',
                    'Invoice requests'
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle size={16} className="text-blue-600 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button className="btn-premium w-full flex items-center justify-center gap-2">
                <MessageCircle size={18} />
                Launch Live Chat
              </button>
            </>
          )}

          {selectedContact === 'email' && (
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 focus-within:ring-2 focus-within:ring-primary-100 transition-all">
                <label className="text-xs font-bold text-slate-500 uppercase">Department</label>
                <select className="w-full bg-transparent border-none p-0 text-sm font-semibold text-slate-700 focus:ring-0 cursor-pointer">
                  <option>General Support</option>
                  <option>B2B / Wholesale</option>
                  <option>Warranty Claim</option>
                </select>
              </div>
              <button className="btn-premium w-full bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/30 flex items-center justify-center gap-2">
                <Mail size={18} />
                Open Mail Client
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
});

const SolidCheck = ({ color = "green" }) => (
  <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-sm ${color === 'green' ? 'bg-green-500' : 'bg-primary-600'}`}>
    <Check size={12} strokeWidth={3} />
  </div>
);

const FAQItem = React.memo(({ item, categoryIdx, questionIdx, isExpanded, isBookmarked, handleQuestionClick, toggleBookmark }) => {
  const handleToggleClick = useCallback(() => handleQuestionClick(categoryIdx, questionIdx), [handleQuestionClick, categoryIdx, questionIdx]);
  const handleBookmarkToggle = useCallback((e) => {
    e.stopPropagation();
    toggleBookmark(categoryIdx, questionIdx);
  }, [toggleBookmark, categoryIdx, questionIdx]);

  return (
    <motion.div
      className={`card-premium overflow-hidden border-l-4 ${isExpanded ? 'border-l-primary-500 ring-1 ring-primary-100' : 'border-l-transparent'}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center">
        <button
          onClick={handleToggleClick}
          className="flex-1 flex justify-between items-center p-5 text-left group"
        >
          <span className={`text-base font-semibold pr-4 transition-colors ${isExpanded ? 'text-primary-700' : 'text-slate-700 group-hover:text-primary-600'}`}>
            {item.q}
          </span>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isExpanded ? 'bg-primary-100 text-primary-600 rotate-180' : 'bg-slate-50 text-slate-400 group-hover:bg-primary-50 group-hover:text-primary-500'}`}>
            <ChevronDown size={18} />
          </div>
        </button>
        <div className="pr-3 border-l border-slate-50 h-[40px] flex items-center">
          <button
            onClick={handleBookmarkToggle}
            className={`p-2 rounded-lg transition-all transform hover:scale-110 ${isBookmarked ? 'text-yellow-500 bg-yellow-50' : 'text-slate-300 hover:text-yellow-400 hover:bg-yellow-50/50'}`}
            title={isBookmarked ? "Remove bookmark" : "Bookmark this question"}
          >
            {isBookmarked ? (
              <BookmarkCheck size={20} className="drop-shadow-sm" />
            ) : (
              <Bookmark size={20} />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            className="px-6 pb-6 pt-0"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="h-px w-full bg-slate-100 mb-4" />
            <div className="text-slate-600 leading-relaxed text-sm md:text-base">
              {item.a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  const faqData = useMemo(() => ([
    {
      title: 'Technical & Installation',
      icon: Zap,
      questions: [
        {
          q: 'Can I install these products myself?',
          a: (
            <div className="space-y-4">
              <p>For safety, we recommend certified electricians for all installations. However, we support DIY for simple setups:</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg">
                  <SolidCheck color="green" />
                  <span className="text-sm"><strong>Plug-and-play:</strong> Simple items like LED bulbs and smart plugs.</span>
                </li>
                <li className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg">
                  <SolidCheck color="green" />
                  <span className="text-sm"><strong>Detailed Manuals:</strong> Included with every product for guidance.</span>
                </li>
                <li className="flex items-start gap-3 bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                  <SolidCheck color="blue" />
                  <span className="text-sm text-blue-900"><strong>Expert Help:</strong> Certified electricians recommended for wiring.</span>
                </li>
              </ul>
            </div>
          )
        },
        {
          q: 'Are your cables fire-retardant?',
          a: (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-100 shadow-sm">
                <div className="bg-white p-1.5 rounded-full shadow-sm">
                  <Check size={16} className="text-green-600" strokeWidth={3} />
                </div>
                <span className="font-bold text-green-800">Yes, 100% Certified Fire-Retardant</span>
              </div>
              <ul className="space-y-2 ml-2 border-l-2 border-slate-100 pl-4">
                <li className="flex items-center gap-2 text-sm">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span>FR & FRLS cables meet <strong>IS 694 standards</strong>.</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span>Low smoke emission for safe evacuation.</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span>Designed for both Support heavy industrial & residential use.</span>
                </li>
              </ul>
            </div>
          )
        },
        {
          q: 'How do I check compatibility for switchgear?',
          a: (
            <div className="space-y-3">
              <p className="mb-2 text-sm font-medium">Ensure seamless integration by checking these key specs:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-primary-200 transition-colors">
                  <h4 className="font-bold text-slate-900 text-sm mb-1 uppercase tracking-wider text-xs">Amperage</h4>
                  <p className="text-sm text-slate-600">Match load rating exactly.</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-primary-200 transition-colors">
                  <h4 className="font-bold text-slate-900 text-sm mb-1 uppercase tracking-wider text-xs">Voltage</h4>
                  <p className="text-sm text-slate-600">Must exceed circuit voltage.</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-primary-200 transition-colors">
                  <h4 className="font-bold text-slate-900 text-sm mb-1 uppercase tracking-wider text-xs">Form Factor</h4>
                  <p className="text-sm text-slate-600">Check module size units.</p>
                </div>
                <button
                  className="p-4 bg-gradient-to-br from-primary-500 to-indigo-600 text-white rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-primary-500/40 transition-all transform hover:scale-[1.02] flex flex-col justify-center items-center text-center cursor-pointer"
                  onClick={() => setSelectedContact('chat')}
                >
                  <span className="font-bold text-sm">Need Help?</span>
                  <div className="flex items-center gap-1 text-xs opacity-90 mt-1">
                    <span>Chat Support</span>
                    <ArrowRight size={10} />
                  </div>
                </button>
              </div>
            </div>
          )
        },
      ],
    },
    {
      title: 'Orders & B2B',
      icon: BookOpen,
      questions: [
        { q: 'How do I place a GST invoice order?', a: 'Enter your GSTIN during checkout in the billing details section. You will receive a tax-compliant invoice via email.' },
        { q: 'Do you offer bulk discounts for contractors?', a: 'Yes! Register as a B2B partner or contact sales@electrostore.com for wholesale pricing tiers on orders above ₹50,000.' },
      ],
    },
    {
      title: 'Shipping & Logistics',
      icon: LifeBuoy,
      questions: [
        { q: 'Do you ship to remote industrial sites?', a: 'Yes, we partner with specialized logistics to deliver to most PIN codes, including industrial zones. Extra charges may apply for remote handling.' },
        { q: 'What if my package arrives damaged?', a: 'Report immediately via "My Orders" -> "Return". For freight shipments, note damages on the POD (Proof of Delivery) before signing.' },
      ]
    }
  ]), []);

  useEffect(() => {
    const savedHistory = JSON.parse(localStorage.getItem('helpCenterSearchHistory') || '[]');
    const savedBookmarks = JSON.parse(localStorage.getItem('helpCenterBookmarks') || '[]');
    setSearchHistory(savedHistory);
    setBookmarkedQuestions(savedBookmarks);
  }, []);

  const saveSearchToHistory = useCallback((query) => {
    if (!query.trim() || query.length < 3) return;
    const newHistory = [query, ...searchHistory.filter(item => item !== query)].slice(0, 5);
    setSearchHistory(newHistory);
    localStorage.setItem('helpCenterSearchHistory', JSON.stringify(newHistory));
  }, [searchHistory]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (query.trim()) saveSearchToHistory(query);
  }, [saveSearchToHistory]);

  const toggleBookmark = useCallback((categoryIdx, questionIdx) => {
    const bookmarkKey = `${categoryIdx}-${questionIdx}`;
    const newBookmarks = bookmarkedQuestions.includes(bookmarkKey)
      ? bookmarkedQuestions.filter(bm => bm !== bookmarkKey)
      : [...bookmarkedQuestions, bookmarkKey];
    setBookmarkedQuestions(newBookmarks);
    localStorage.setItem('helpCenterBookmarks', JSON.stringify(newBookmarks));
  }, [bookmarkedQuestions]);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem('helpCenterSearchHistory');
  }, []);

  const filteredFAQs = useMemo(() => {
    if (!searchQuery) return faqData;
    return faqData.map((category) => ({
      ...category,
      questions: category.questions.filter((item) =>
        item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (typeof item.a === 'string' && item.a.toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    })).filter((category) => category.questions.length > 0);
  }, [faqData, searchQuery]);

  const displayCategories = searchQuery ? filteredFAQs : faqData;
  const handleQuestionClick = useCallback((categoryIdx, questionIdx) => {
    const key = `${categoryIdx}-${questionIdx}`;
    setExpandedQuestion(expandedQuestion === key ? null : key);
  }, [expandedQuestion]);

  const handleContactClick = useCallback((type) => setSelectedContact(type), []);
  const closeContactModal = useCallback(() => setSelectedContact(null), []);
  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    if (!e.target.value.trim()) setShowHistory(false);
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="relative bg-slate-900 pb-32 pt-20 overflow-hidden">
        {/* Abstract Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[20%] w-[500px] h-[500px] bg-primary-600/20 rounded-full blur-[100px] animate-float opacity-70"></div>
          <div className="absolute bottom-[-10%] right-[10%] w-[400px] h-[400px] bg-indigo-600/20 rounded-full blur-[100px] animate-float opacity-60" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-[20%] left-[-10%] w-[300px] h-[300px] bg-teal-500/10 rounded-full blur-[80px] animate-pulse-slow"></div>
        </div>

        <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800/50 border border-slate-700 backdrop-blur-md text-primary-300 text-sm font-medium mb-8"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <LifeBuoy size={16} className="text-primary-400" />
            <span className="tracking-wide text-xs uppercase font-bold">Help Center & Support</span>
          </motion.div>

          <motion.h1
            className="text-4xl md:text-6xl font-extrabold text-white mb-6 tracking-tight"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            How can we <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">help you?</span>
          </motion.h1>

          <motion.p
            className="text-slate-400 text-lg mb-10 max-w-2xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Search through our knowledge base or get in touch with our expert support team.
          </motion.p>

          {/* Search Bar */}
          <motion.div
            className="max-w-2xl mx-auto relative"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary-600 to-indigo-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex items-center bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-2">
                <div className="pl-4 text-slate-400 group-focus-within:text-primary-500 transition-colors">
                  <Search size={24} />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onBlur={() => saveSearchToHistory(searchQuery)}
                  onFocus={() => setShowHistory(true)}
                  placeholder="Ask a question..."
                  className="w-full pl-4 pr-12 py-3 bg-transparent text-lg text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all">
                    <X size={20} />
                  </button>
                )}
              </div>
            </div>

            {/* History Dropdown */}
            <AnimatePresence>
              {showHistory && searchHistory.length > 0 && !searchQuery && (
                <motion.div
                  className="absolute top-full left-0 right-0 mt-3 glass-panel rounded-xl overflow-hidden py-2 text-left z-20"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="px-4 py-2 flex justify-between items-center border-b border-slate-100 mb-1">
                    <span className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1"><Clock size={12} /> Recent Searches</span>
                    <button onClick={clearSearchHistory} className="text-xs text-red-500 font-bold hover:bg-red-50 px-2 py-1 rounded transition-colors">Clear</button>
                  </div>
                  {searchHistory.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => { handleSearch(item); setShowHistory(false); }}
                      className="w-full text-left px-4 py-3 text-sm text-slate-600 hover:bg-primary-50 hover:text-primary-700 transition-colors flex items-center justify-between group"
                    >
                      <span>{item}</span>
                      <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary-400" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-20 pb-20">

        {/* Bookmarks */}
        {bookmarkedQuestions.length > 0 && !searchQuery && (
          <div className="mb-10 glass-panel rounded-2xl p-6 animate-fade-in border-l-4 border-l-yellow-400">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <div className="p-2 bg-yellow-100 text-yellow-600 rounded-lg">
                <BookmarkCheck size={20} />
              </div>
              Saved Answers
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bookmarkedQuestions.map(bm => {
                const [cId, qId] = bm.split('-').map(Number);
                const q = faqData[cId]?.questions[qId];
                return q ? (
                  <button key={bm} onClick={() => handleQuestionClick(cId, qId)} className="text-left text-sm text-slate-700 bg-yellow-50/50 hover:bg-yellow-50 p-4 rounded-xl border border-yellow-100 hover:border-yellow-300 transition-all flex items-center justify-between group">
                    <span className="truncate font-medium">{q.q}</span>
                    <ChevronRight size={16} className="text-yellow-400 group-hover:text-yellow-600" />
                  </button>
                ) : null;
              })}
            </div>
          </div>
        )}

        {/* FAQ Sections */}
        <div className="space-y-12">
          {displayCategories.map((cat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
            >
              <div className="flex items-center gap-4 mb-6 ml-2">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center text-primary-600 transform -rotate-3">
                  <cat.icon size={24} />
                </div>
                <h2 className={`text-2xl font-bold ${!searchQuery && cat.title.includes('Technical') ? 'text-white drop-shadow-md' : 'text-slate-800'}`}>
                  {cat.title}
                </h2>
              </div>

              <motion.div
                className="space-y-4"
                variants={{
                  hidden: { opacity: 0 },
                  show: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.1
                    }
                  }
                }}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
              >
                {cat.questions.map((q, qIdx) => {
                  const key = `${idx}-${qIdx}`;
                  return (
                    <FAQItem
                      key={key}
                      item={q}
                      categoryIdx={idx}
                      questionIdx={qIdx}
                      isExpanded={expandedQuestion === key}
                      isBookmarked={bookmarkedQuestions.includes(key)}
                      handleQuestionClick={handleQuestionClick}
                      toggleBookmark={toggleBookmark}
                    />
                  )
                })}
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Footer Contact */}
        <div className="mt-20">
          <div className="text-center mb-10">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Still need help?</h3>
            <p className="text-slate-500">Choose one of our support channels below</p>
          </div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.1 }}
          >
            {[
              { id: 'phone', icon: Phone, title: 'Call Support', desc: 'Mon-Sat 9AM-9PM', color: 'text-green-600', bg: 'bg-green-50', hover: 'group-hover:bg-green-100', border: 'hover:border-green-200' },
              { id: 'chat', icon: MessageCircle, title: 'Live Chat', desc: 'Instant Response', color: 'text-blue-600', bg: 'bg-blue-50', hover: 'group-hover:bg-blue-100', border: 'hover:border-blue-200' },
              { id: 'email', icon: Mail, title: 'Email Us', desc: '24hr Turnaround', color: 'text-purple-600', bg: 'bg-purple-50', hover: 'group-hover:bg-purple-100', border: 'hover:border-purple-200' },
            ].map((c) => (
              <motion.button
                key={c.id}
                onClick={() => handleContactClick(c.id)}
                className={`group bg-white p-8 rounded-3xl border border-slate-100 shadow-premium transition-all duration-300 hover:-translate-y-1 ${c.border}`}
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
              >
                <div className={`w-16 h-16 ${c.bg} rounded-2xl flex items-center justify-center mx-auto mb-6 transition-colors ${c.hover} shadow-inner`}>
                  <c.icon size={28} className={c.color} />
                </div>
                <p className="font-bold text-xl text-slate-900 mb-1">{c.title}</p>
                <p className="text-sm font-medium text-slate-400">{c.desc}</p>
              </motion.button>
            ))}
          </motion.div>
        </div>
      </div>

      <ContactModal selectedContact={selectedContact} closeContactModal={closeContactModal} />
      {showHistory && <div className="fixed inset-0 z-10" onClick={() => setShowHistory(false)} />}
    </div>
  );
}

export default HelpCenter;