import React, { useEffect, useState } from 'react';
import { Bell } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import NotificationDropdown from "./NotificationDropdown";

const NotificationButton = ({ mode = 'light' }) => {
    const { unreadCount, toggleDropdown, isOpen } = useNotifications();

    // Determine colors based on mode (light = white bg, dark = dark bg like header)
    const isDark = mode === 'dark';

    // Icon color logic
    const iconColorClass = isDark
        ? (isOpen || unreadCount > 0 ? 'text-white' : 'text-blue-200') // Dark mode (Header)
        : (isOpen || unreadCount > 0 ? 'text-blue-600' : 'text-gray-600'); // Light mode (Admin)

    // Background hover logic
    const hoverClass = isDark
        ? (isOpen ? 'bg-blue-800' : 'hover:bg-blue-800')
        : (isOpen ? 'bg-blue-100' : 'hover:bg-gray-100');

    // Shake logic: continuously shake if unread items exist and dropdown is closed
    const isShaking = unreadCount > 0 && !isOpen;

    return (
        <div className="relative">
            <button
                onClick={toggleDropdown}
                className={`relative p-2.5 rounded-full transition-all duration-300 group ${hoverClass} ${isShaking ? 'animate-shake' : 'hover:scale-110 hover:shadow-lg hover:shadow-primary-500/20'}`}
                title="Notifications"
            >
                <Bell className={`w-5 h-5 md:w-6 md:h-6 ${iconColorClass} transition-colors group-hover:rotate-12 duration-300`} />
                {unreadCount > 0 && (
                    <span className={`
                        absolute top-0 right-0 text-white text-[10px] md:text-xs font-bold rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center ring-2 shadow-sm animate-pulse
                        ${isDark ? 'bg-red-500 ring-blue-900' : 'bg-red-600 ring-white'}
                    `}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>
            <NotificationDropdown />
        </div>
    );
};

export default NotificationButton;
