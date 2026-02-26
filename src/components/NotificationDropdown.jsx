import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, ShoppingBag, RefreshCw, Package, AlertCircle, Tag, Info } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';

const NotificationDropdown = () => {
    const {
        notifications,
        unreadCount,
        isLoading,
        isOpen,
        setIsOpen,
        markAsRead
    } = useNotifications();

    const { currentUser } = useAuth();

    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    if (!isOpen) return null;

    const getIcon = (type) => {
        switch (type) {
            case 'order': return <ShoppingBag className="w-5 h-5 text-blue-500" />;
            case 'return': return <RefreshCw className="w-5 h-5 text-orange-500" />;
            case 'bulk_order': return <Package className="w-5 h-5 text-purple-500" />;
            case 'assignment': return <AlertCircle className="w-5 h-5 text-green-500" />;
            case 'promotion': return <Tag className="w-5 h-5 text-pink-500" />;
            default: return <Info className="w-5 h-5 text-gray-500" />;
        }
    };

    const handleNotificationClick = (notification) => {
        if (!notification.isRead) {
            markAsRead(notification._id);
        }

        setIsOpen(false);

        // If it's an admin notification, go to admin dashboard
        if (notification.link && notification.link.includes('/admin')) {
            window.location.hash = notification.link.replace('/', '');
        } else {
            // Otherwise, ALWAYS go to the full notifications page
            window.location.hash = 'notifications';
        }
    };

    const handleBuyNowClick = (e, link) => {
        e.stopPropagation();
        setIsOpen(false);
        if (link) {
            // Remove leading slash for hash navigation if present
            const targetHash = link.startsWith('/') ? link.substring(1) : link;
            window.location.hash = targetHash;
        }
    };

    const handleMarkAllRead = (e) => {
        e.stopPropagation();
        markAsRead('all');
    };

    // Dropdown Content
    const dropdownContent = (
        <>
            {/* Mobile Overlay Backdrop */}
            <div className="fixed inset-0 bg-black/50 z-[90] md:hidden" onClick={() => setIsOpen(false)} />

            {/* Dropdown Container
                Mobile: Fixed positioning relative to viewport (Portal ensures this works)
                Desktop: Absolute positioning relative to parent (NotificationButton)
             */}
            <div className="fixed inset-x-4 top-20 bottom-4 md:absolute md:inset-auto md:right-0 md:top-full md:mt-2 md:bottom-auto w-auto md:w-96 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-200 origin-top-right flex flex-col">
                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">Notifications</h3>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsOpen(false);
                            }}
                            className="p-1 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
                            title="Close"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={handleMarkAllRead}
                            className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 px-2 py-1 rounded-full hover:bg-blue-50 transition-colors"
                        >
                            <Check className="w-3 h-3" /> Mark all read
                        </button>
                    )}
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto max-h-[70vh] md:max-h-[60vh]">
                    {isLoading && notifications.length === 0 ? (
                        <div className="py-8 text-center text-gray-400">
                            <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                            Loading...
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="py-12 text-center text-gray-400 flex flex-col items-center">
                            <Bell className="w-12 h-12 mb-3 text-gray-200" />
                            <p className="text-sm">No notifications yet</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-50">
                            {notifications.slice(0, 5).map((notification) => (
                                <div
                                    key={notification._id}
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer relative group ${!notification.isRead ? 'bg-blue-50/30' : ''
                                        }`}
                                >
                                    {!notification.isRead && (
                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1 h-16 bg-blue-500 rounded-r-md"></span>
                                    )}
                                    <div className="flex gap-3">
                                        <div className={`mt-1 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${!notification.isRead ? 'bg-white shadow-sm' : 'bg-gray-100'
                                            }`}>
                                            {getIcon(notification.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm ${!notification.isRead ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                                                {notification.title}
                                            </p>
                                            <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">
                                                {notification.message}
                                            </p>
                                            <p className="text-xs text-gray-400 mt-2 flex items-center gap-2">
                                                {new Date(notification.createdAt).toLocaleDateString()} • {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>

                                            {notification.type === 'promotion' && notification.link && (
                                                <button
                                                    onClick={(e) => handleBuyNowClick(e, notification.link)}
                                                    className="mt-2 text-xs bg-gradient-to-r from-pink-500 to-rose-500 text-white px-3 py-1.5 rounded-full font-medium shadow-sm hover:shadow-md hover:from-pink-600 hover:to-rose-600 transition-all flex items-center gap-1 w-fit">
                                                    <ShoppingBag className="w-3 h-3" /> Buy Now
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-center">
                    <button
                        onClick={() => {
                            setIsOpen(false);
                            // Check for admin based on currentUser role from AuthContext
                            const isAdmin = currentUser && ['superadmin', 'admin', 'staff', 'manager'].includes(currentUser.role);
                            if (isAdmin) {
                                window.location.hash = 'admin/notifications';
                            } else {
                                window.location.hash = 'notifications';
                            }
                        }}
                        className="text-xs text-gray-500 hover:text-gray-700 font-medium w-full"
                    >
                        View All History
                    </button>
                </div>
            </div>
        </>
    );

    // Use Portal for Mobile to escape Header stacking context
    if (isMobile) {
        return createPortal(dropdownContent, document.body);
    }

    // Use Inline for Desktop to maintain relative positioning
    return dropdownContent;
};

export default NotificationDropdown;
