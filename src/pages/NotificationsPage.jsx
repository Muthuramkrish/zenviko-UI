import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../context/NotificationContext';
import { Bell, Check, ShoppingBag, RefreshCw, Package, AlertCircle, Info, ExternalLink, ChevronLeft, ChevronRight, ArrowLeft, Tag, Clock } from 'lucide-react';

const NotificationsPage = ({ onBack, isAdmin = false }) => {
    const { notifications, markAsRead, unreadCount } = useNotifications();
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Scroll to top when page changes
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [currentPage]);

    // Pagination Logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentNotifications = notifications.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(notifications.length / itemsPerPage);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
    };

    const getIcon = (type) => {
        switch (type) {
            case 'order': return <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />;
            case 'return': return <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500" />;
            case 'bulk_order': return <Package className="w-5 h-5 sm:w-6 sm:h-6 text-purple-500" />;
            case 'assignment': return <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-green-500" />;
            case 'promotion': return <Tag className="w-5 h-5 sm:w-6 sm:h-6 text-pink-500" />;
            default: return <Info className="w-5 h-5 sm:w-6 sm:h-6 text-gray-500" />;
        }
    };

    const handleNotificationClick = (notification) => {
        if (!notification.isRead) {
            markAsRead(notification._id);
        }
        // Only navigate if it's NOT a promotion (promotions use the Buy Now button)
        // or if it's an admin link
        if (notification.type !== 'promotion' && notification.link) {
            if (notification.link.includes('/admin')) {
                window.location.hash = notification.link.replace('/', '');
            } else {
                const targetHash = notification.link.startsWith('/') ? notification.link.substring(1) : notification.link;
                window.location.hash = targetHash;
            }
        }
    };

    const handleBuyNowClick = (e, link) => {
        e.stopPropagation();
        if (link) {
            const targetHash = link.startsWith('/') ? link.substring(1) : link;
            window.location.hash = targetHash;
        }
    };

    const PaginationControls = () => {
        if (totalPages <= 1) return null;

        return (
            <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
                <div className="flex flex-1 justify-between sm:hidden">
                    <button
                        onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className={`relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        Previous
                    </button>
                    <button
                        onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className={`relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        Next
                    </button>
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm text-gray-700">
                            Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to <span className="font-medium">{Math.min(indexOfLastItem, notifications.length)}</span> of <span className="font-medium">{notifications.length}</span> results
                        </p>
                    </div>
                    <div>
                        <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className={`relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <span className="sr-only">Previous</span>
                                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                            </button>

                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    key={i + 1}
                                    onClick={() => handlePageChange(i + 1)}
                                    aria-current={currentPage === i + 1 ? 'page' : undefined}
                                    className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === i + 1
                                        ? 'z-10 bg-indigo-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
                                        : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                                        }`}
                                >
                                    {i + 1}
                                </button>
                            ))}

                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className={`relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <span className="sr-only">Next</span>
                                <ChevronRight className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </nav>
                    </div>
                </div>
            </div>
        );
    };

    if (isAdmin) {
        return (
            <div className="p-3 xs:p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto min-h-screen font-sans text-slate-600 font-medium">
                {/* Admin Header */}
                <motion.div
                    className="mb-6 xs:mb-8"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                        <div className="flex items-center justify-between w-full sm:w-auto">
                            <h1 className="text-xl xs:text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2 xs:gap-3 tracking-tight">
                                <div className="p-2 xs:p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                                    <Bell className="w-6 h-6 xs:w-8 xs:h-8 text-primary-600" />
                                </div>
                                <span>Notification History</span>
                            </h1>
                        </div>
                        <div className="flex flex-col xs:flex-row items-center gap-2 xs:gap-3 w-full sm:w-auto">
                            {unreadCount > 0 && (
                                <button
                                    onClick={() => markAsRead('all')}
                                    className="w-full xs:w-auto flex items-center justify-center gap-2 px-4 xs:px-6 py-2.5 bg-white text-primary-600 text-sm font-bold rounded-xl shadow-sm border border-primary-100 hover:bg-primary-50 transition-all active:scale-95"
                                >
                                    <Check className="w-4 h-4" />
                                    <span>Mark all read</span>
                                </button>
                            )}
                            <button
                                onClick={onBack}
                                className="w-full xs:w-auto flex items-center justify-center gap-2 px-4 xs:px-6 py-2.5 bg-primary-900 text-white text-sm font-bold rounded-xl shadow-lg shadow-primary-500/30 hover:bg-primary-800 transition-all active:scale-95"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Back to Dashboard</span>
                            </button>
                        </div>
                    </div>
                </motion.div>

                {/* Admin Content Card */}
                <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden animate-fade-in-up flex flex-col min-h-[60vh]">
                    {/* Top Pagination */}
                    <div className="border-b border-gray-100">
                        <PaginationControls />
                    </div>

                    {/* List */}
                    <motion.div
                        className="divide-y divide-gray-100 flex-1"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ staggerChildren: 0.1 }}
                    >
                        {notifications.length === 0 ? (
                            <motion.div
                                className="py-20 text-center text-gray-400 flex flex-col items-center justify-center h-full px-4"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5 }}
                            >
                                <div className="p-6 bg-gray-50 rounded-full mb-4">
                                    <Bell className="w-12 h-12 text-gray-300" />
                                </div>
                                <p className="text-lg font-bold text-gray-500">No notifications found</p>
                                <p className="text-sm mt-1 text-gray-400">Your notification history is empty.</p>
                            </motion.div>
                        ) : (
                            currentNotifications.map((notification, index) => (
                                <motion.div
                                    key={notification._id}
                                    onClick={() => handleNotificationClick(notification)}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className={`p-3 xs:p-4 sm:p-6 hover:bg-slate-50 transition-all cursor-pointer relative group border-l-4 ${!notification.isRead ? 'bg-primary-50/10 border-primary-500' : 'border-transparent'
                                        }`}
                                >
                                    <div className="flex gap-3 sm:gap-4">
                                        <div className={`flex-shrink-0 w-10 h-10 xs:w-12 xs:h-12 rounded-2xl flex items-center justify-center shadow-sm ${!notification.isRead ? 'bg-white text-primary-600 ring-1 ring-primary-100' : 'bg-gray-100 text-gray-500'
                                            }`}>
                                            {getIcon(notification.type)}
                                        </div>

                                        <div className="flex-1 min-w-0 py-0.5">
                                            <div className="flex flex-col xs:flex-row xs:justify-between xs:items-start gap-1 xs:gap-4">
                                                <h3 className={`text-sm xs:text-base ${!notification.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                                                    {notification.title}
                                                </h3>
                                                <span className="text-xs font-bold text-slate-400 whitespace-nowrap bg-slate-50 px-2 py-1 rounded-lg border border-slate-100 w-fit">
                                                    {new Date(notification.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>

                                            <p className="text-xs xs:text-sm text-slate-600 mt-1.5 xs:mt-2 leading-relaxed text-justify w-full">
                                                {notification.message}
                                            </p>

                                            <div className="mt-2 xs:mt-3 flex items-center justify-between gap-4">
                                                <span className="text-xs text-slate-400 font-bold flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>

                                                {notification.link && (
                                                    <span className="text-xs font-bold text-primary-600 group-hover:text-primary-700 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                        View Details <ExternalLink className="w-3 h-3" />
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </motion.div>

                    {/* Bottom Pagination */}
                    <div className="border-t border-gray-100">
                        <PaginationControls />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-safe">
            {/* Enhanced Header - Matches CartPage */}
            <motion.div
                className="bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-100 sticky top-0 z-30"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
                        <button
                            onClick={() => onBack ? onBack() : window.history.back()}
                            className="flex items-center text-gray-600 hover:text-gray-900 transition-all duration-500 text-sm md:text-base hover:scale-110 group bg-white/50 backdrop-blur-sm rounded-xl px-3 py-2 hover:bg-white/80 hover:shadow-lg border border-gray-200/50 hover:border-gray-300"
                        >
                            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 sm:mr-2 group-hover:-translate-x-1 group-hover:scale-110 transition-all duration-300" />
                            <span className="hidden sm:inline font-medium">Back</span>
                        </button>
                        <h1 className="text-sm sm:text-lg font-semibold text-gray-900 text-center flex-1 truncate px-1 flex items-center justify-center gap-1.5 leading-tight">
                            <Bell className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                            <span className="truncate">Notifications</span>
                        </h1>
                        {unreadCount > 0 ? (
                            <button
                                onClick={() => markAsRead('all')}
                                className="flex items-center justify-center sm:justify-start text-blue-600 hover:text-blue-700 transition-all duration-500 text-xs sm:text-sm hover:scale-105 group bg-blue-50/50 backdrop-blur-sm rounded-xl p-2 sm:px-4 hover:bg-blue-100/80 hover:shadow-lg border border-blue-200/50 hover:border-blue-300 min-w-[36px] sm:min-w-fit"
                                title="Mark all as read"
                            >
                                <Check className="w-4 h-4 sm:mr-2" />
                                <span className="hidden sm:inline font-medium">Mark read</span>
                            </button>
                        ) : (
                            <div className="w-[36px] sm:w-[100px]"></div> /* Spacer to balance header */
                        )}
                    </div>
                </div>
            </motion.div>

            <div className="pt-3 pb-12 px-2.5 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col min-h-[60vh]">
                        {/* Top Pagination */}
                        <PaginationControls />

                        {/* List */}
                        <motion.div
                            className="divide-y divide-gray-100 flex-1"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ staggerChildren: 0.1 }}
                        >
                            <AnimatePresence mode="wait">
                                {notifications.length === 0 ? (
                                    <motion.div
                                        key="empty"
                                        className="py-12 sm:py-20 text-center text-gray-400 flex flex-col items-center justify-center h-full px-4"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 0.5 }}
                                    >
                                        <Bell className="w-10 h-10 sm:w-16 sm:h-16 mb-4 text-gray-200" />
                                        <p className="text-sm sm:text-lg font-medium text-gray-500">No notifications yet</p>
                                        <p className="text-xs sm:text-sm mt-1">We'll let you know when something important happens.</p>
                                    </motion.div>
                                ) : (
                                    currentNotifications.map((notification) => (
                                        <motion.div
                                            key={notification._id}
                                            onClick={() => handleNotificationClick(notification)}
                                            layout
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 20, scale: 0.95 }}
                                            transition={{ duration: 0.3 }}
                                            className={`p-3 sm:p-6 hover:bg-gray-50 transition-colors cursor-pointer relative group ${!notification.isRead ? 'bg-blue-50/40' : ''}`}
                                        >
                                            {!notification.isRead && (
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500" />
                                            )}

                                            <div className="flex gap-2.5 sm:gap-4">
                                                <div className={`flex-shrink-0 w-8 h-8 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mt-0.5 ${!notification.isRead ? 'bg-white shadow-sm ring-1 ring-blue-100' : 'bg-gray-100'}`}>
                                                    {getIcon(notification.type)}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-0.5 sm:gap-4 mb-0.5">
                                                        <h3 className={`text-sm sm:text-base leading-snug ${!notification.isRead ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                                            {notification.title}
                                                        </h3>
                                                        <span className="text-[10px] sm:text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                                                            {new Date(notification.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </div>

                                                    <p className="text-xs sm:text-sm text-gray-600 mt-1.5 leading-relaxed text-justify line-clamp-3 sm:line-clamp-none">
                                                        {notification.message}
                                                    </p>

                                                    <div className="mt-2.5 flex items-center justify-between">
                                                        <span className="text-[10px] sm:text-xs text-gray-400">
                                                            {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        {notification.type === 'promotion' && notification.link ? (
                                                            <button
                                                                onClick={(e) => handleBuyNowClick(e, notification.link)}
                                                                className="text-[10px] sm:text-sm bg-gradient-to-r from-pink-500 to-rose-500 text-white px-3 py-1 rounded-full font-medium shadow-sm hover:shadow-md hover:from-pink-600 hover:to-rose-600 transition-all flex items-center gap-1 group-hover:scale-105"
                                                            >
                                                                <ShoppingBag className="w-3 h-3" /> Buy Now
                                                            </button>
                                                        ) : notification.link && (
                                                            <span className="text-[10px] sm:text-xs font-semibold text-indigo-600 group-hover:underline flex items-center gap-1">
                                                                View Details <ExternalLink className="w-3 h-3" />
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </AnimatePresence>
                        </motion.div>

                        {/* Bottom Pagination */}
                        <PaginationControls />

                        {/* Footer */}
                        <div className="bg-gray-50 px-4 sm:px-6 py-4 border-t border-gray-100 text-center">
                            <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium text-xs sm:text-sm">
                                Back to Home
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NotificationsPage;
