import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import { API_BASE_URL } from '../api/product.js';
import { playNotificationSound } from '../utils/Sound';


const NotificationContext = createContext();

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};

export const NotificationProvider = ({ children }) => {
    const { currentUser } = useAuth();
    const token = currentUser?.token;
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const pollingIntervalRef = useRef(null);
    const previousUnreadCountRef = useRef(0);

    const tokenRef = useRef(token);

    useEffect(() => {
        tokenRef.current = token;
    }, [token]);

    const fetchNotifications = async (isBackground = false) => {
        const currentToken = tokenRef.current;
        if (!currentToken) return;

        if (!isBackground) setIsLoading(true);

        try {
            const response = await axios.get(`${API_BASE_URL}/api/notifications`, {
                headers: { Authorization: `Bearer ${currentToken}` },
                params: { limit: 20 }
            });

            if (response.data.success) {
                const newUnreadCount = response.data.totalUnread;
                if (isBackground && newUnreadCount > previousUnreadCountRef.current) {
                    playNotificationSound('info');
                }
                setNotifications(response.data.notifications);
                setUnreadCount(newUnreadCount);
                previousUnreadCountRef.current = newUnreadCount;
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            if (!isBackground) setIsLoading(false);
        }
    };

    const markAsRead = async (notificationId) => {
        try {
            // Optimistic update
            if (notificationId === 'all') {
                setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                setUnreadCount(0);
            } else {
                setNotifications(prev => prev.map(n =>
                    n._id === notificationId ? { ...n, isRead: true } : n
                ));
                setUnreadCount(prev => Math.max(0, prev - 1));
            }

            await axios.put(`${API_BASE_URL}/api/notifications/read/${notificationId}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Refresh to ensure sync
            fetchNotifications(true);
        } catch (error) {
            console.error('Error marking notification read:', error);
            // Revert if needed (simplified here)
        }
    };

    const deleteNotification = async (notificationId) => {
        // Future implementation if needed
    };

    const toggleDropdown = () => {
        const newState = !isOpen;
        setIsOpen(newState);
        if (newState) {
            // Refresh when opening
            fetchNotifications(true);
        }
    };

    // Initial fetch and polling
    useEffect(() => {
        if (currentUser && token) {
            fetchNotifications();

            // Poll every 30 seconds
            pollingIntervalRef.current = setInterval(() => {
                fetchNotifications(true);
            }, 30000);
        } else {
            setNotifications([]);
            setUnreadCount(0);
        }

        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
        };
    }, [currentUser, token]);

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            isLoading,
            isOpen,
            setIsOpen,
            toggleDropdown,
            markAsRead,
            fetchNotifications
        }}>
            {children}
        </NotificationContext.Provider>
    );
};
