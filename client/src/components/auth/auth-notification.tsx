import * as React from "react";
import SuccessToast from "./success-toast";
import ErrorToast from "./error-toast";

export interface NotificationData {
  type: 'success' | 'error';
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  retry?: {
    label: string;
    onClick: () => void;
  };
}

interface AuthNotificationProps {
  notification: NotificationData | null;
  onClose: () => void;
}

export default function AuthNotification({ notification, onClose }: AuthNotificationProps) {
  React.useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        onClose();
      }, notification.duration || 5000);

      return () => clearTimeout(timer);
    }
  }, [notification, onClose]);

  if (!notification) return null;

  if (notification.type === 'success') {
    return (
      <SuccessToast
        message={notification.message}
        onClose={onClose}
        action={notification.action}
      />
    );
  }

  if (notification.type === 'error') {
    return (
      <ErrorToast
        message={notification.message}
        onClose={onClose}
        action={notification.action}
        retry={notification.retry}
      />
    );
  }

  return null;
}

// Hook pour gérer les notifications d'authentification
export function useAuthNotification() {
  const [notification, setNotification] = React.useState<NotificationData | null>(null);

  const showSuccess = React.useCallback((message: string, options?: Partial<NotificationData>) => {
    setNotification({
      type: 'success',
      message,
      ...options
    });
  }, []);

  const showError = React.useCallback((message: string, options?: Partial<NotificationData>) => {
    setNotification({
      type: 'error',
      message,
      ...options
    });
  }, []);

  const closeNotification = React.useCallback(() => {
    setNotification(null);
  }, []);

  return {
    notification,
    showSuccess,
    showError,
    closeNotification
  };
}

// Export du composant AuthNotification
export { AuthNotification };