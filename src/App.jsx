import Root from './pages/Root';
import { NotificationProvider } from './context/NotificationContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ModalProvider } from './context/ModalContext';

function App() {
  return (
    <>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <ModalProvider>
              <Root />
            </ModalProvider>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </>
  );
}

export default App;