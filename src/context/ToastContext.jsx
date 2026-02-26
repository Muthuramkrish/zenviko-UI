import React, { createContext, useContext, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, AlertTriangle, Info, XCircle } from 'lucide-react';
import { playNotificationSound } from '../utils/Sound';

const ToastContext = createContext();

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

const Toast = ({ id, message, type, onClose }) => {
    const [isExiting, setIsExiting] = useState(false);

    const handleClose = () => {
        setIsExiting(true);
        setTimeout(() => {
            onClose(id);
        }, 300); // Match animation duration
    };

    // Auto dismiss
    React.useEffect(() => {
        const timer = setTimeout(handleClose, 3000);
        return () => clearTimeout(timer);
    }, []);

    const icons = {
        success: <CheckCircle className="w-6 h-6 text-green-500" />,
        error: <XCircle className="w-6 h-6 text-red-500" />,
        warning: <AlertTriangle className="w-6 h-6 text-yellow-500" />,
        info: <Info className="w-6 h-6 text-blue-500" />
    };

    const bgColors = {
        success: 'bg-white border-l-4 border-green-500',
        error: 'bg-white border-l-4 border-red-500',
        warning: 'bg-white border-l-4 border-yellow-500',
        info: 'bg-white border-l-4 border-blue-500'
    };

    return (
        <div
            className={`
                flex items-center w-full md:w-auto md:min-w-[320px] max-w-sm p-4 mb-4 text-gray-800 shadow-xl rounded-lg border border-gray-100
                transition-all duration-300 ease-in-out transform pointer-events-auto
                ${bgColors[type] || bgColors.info}
                ${isExiting ? 'translate-x-[120%] opacity-0' : 'translate-x-0 opacity-100'}
                animate-slide-in-right
            `}
            role="alert"
        >
            <div className="flex-shrink-0">
                {icons[type] || icons.info}
            </div>
            <div className="ml-3 text-sm font-medium">
                {message}
            </div>
            <button
                onClick={handleClose}
                className="ml-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex h-8 w-8"
                aria-label="Close"
            >
                <X className="w-5 h-5" />
            </button>
        </div >
    );
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'info') => {
        const id = Date.now().toString();
        setToasts((prev) => [...prev, { id, message, type }]);
        playNotificationSound(type);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const success = (message) => addToast(message, 'success');
    const error = (message) => addToast(message, 'error');
    const warning = (message) => addToast(message, 'warning');
    const info = (message) => addToast(message, 'info');

    return (
        <ToastContext.Provider value={{ addToast, success, error, warning, info }}>
            {children}
            {createPortal(
                <div className="fixed top-0 left-0 right-0 md:left-auto md:top-5 md:right-5 z-[9999] flex flex-col gap-2 p-4 md:p-0 pointer-events-none">
                    {toasts.map((toast) => (
                        <Toast
                            key={toast.id}
                            {...toast}
                            onClose={removeToast}
                        />
                    ))}
                </div>,
                document.body
            )}
        </ToastContext.Provider>
    );
};
