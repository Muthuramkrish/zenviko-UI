import React, { createContext, useContext, useState, useCallback } from 'react';
import ConfirmationModal from '../components/ConfirmationModal';

const ModalContext = createContext();

export const useModal = () => {
    const context = useContext(ModalContext);
    if (!context) {
        throw new Error('useModal must be used within a ModalProvider');
    }
    return context;
};

export const ModalProvider = ({ children }) => {
    const [modalState, setModalState] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'danger',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        onConfirm: () => { },
        onCancel: () => { }
    });

    const [isLoading, setIsLoading] = useState(false);

    // Promise-based confirm function
    const confirm = useCallback(({
        title,
        message,
        type = 'danger',
        confirmText = 'Confirm',
        cancelText = 'Cancel'
    }) => {
        return new Promise((resolve) => {
            setModalState({
                isOpen: true,
                title,
                message,
                type,
                confirmText,
                cancelText,
                onConfirm: () => {
                    resolve(true);
                    setModalState(prev => ({ ...prev, isOpen: false }));
                },
                onCancel: () => {
                    resolve(false);
                    setModalState(prev => ({ ...prev, isOpen: false }));
                }
            });
        });
    }, []);

    const close = useCallback(() => {
        setModalState(prev => ({ ...prev, isOpen: false }));
    }, []);

    // Also support custom content modals if needed later, but this is specific for confirm

    return (
        <ModalContext.Provider value={{ confirm, close, setIsLoading }}>
            {children}
            <ConfirmationModal
                {...modalState}
                isLoading={isLoading}
                onClose={() => modalState.onCancel()}
            />
        </ModalContext.Provider>
    );
};
