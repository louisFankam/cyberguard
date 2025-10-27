import * as React from "react";
import { NotificationModal, type NotificationType } from "@/components/ui/notification-modal";

interface NotificationState {
  isOpen: boolean;
  type: NotificationType;
  title: string;
  message?: string;
  details?: string;
  actionText?: string;
  onAction?: () => void;
  autoClose?: boolean;
}

interface NotificationContextType {
  showNotification: (type: NotificationType, title: string, options?: {
    message?: string;
    details?: string;
    actionText?: string;
    onAction?: () => void;
    autoClose?: boolean;
  }) => void;
  showSuccess: (title: string, options?: {
    message?: string;
    details?: string;
    actionText?: string;
    onAction?: () => void;
  }) => void;
  showError: (title: string, options?: {
    message?: string;
    details?: string;
    actionText?: string;
    onAction?: () => void;
  }) => void;
  showWarning: (title: string, options?: {
    message?: string;
    details?: string;
    actionText?: string;
    onAction?: () => void;
  }) => void;
  showInfo: (title: string, options?: {
    message?: string;
    details?: string;
    actionText?: string;
    onAction?: () => void;
  }) => void;
}

const NotificationContext = React.createContext<NotificationContextType | undefined>(undefined);

export function useNotificationModal() {
  const context = React.useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotificationModal must be used within a NotificationProvider");
  }
  return context;
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notification, setNotification] = React.useState<NotificationState>({
    isOpen: false,
    type: "info",
    title: "",
  });

  const showNotification = React.useCallback((
    type: NotificationType,
    title: string,
    options?: {
      message?: string;
      details?: string;
      actionText?: string;
      onAction?: () => void;
      autoClose?: boolean;
    }
  ) => {
    setNotification({
      isOpen: true,
      type,
      title,
      ...options,
    });
  }, []);

  const hideNotification = React.useCallback(() => {
    setNotification(prev => ({ ...prev, isOpen: false }));
  }, []);

  const showSuccess = React.useCallback((title: string, options?: Omit<NonNullable<Parameters<typeof showNotification>[2]>, 'autoClose'>) => {
    showNotification("success", title, { ...options, autoClose: true });
  }, [showNotification]);

  const showError = React.useCallback((title: string, options?: Omit<NonNullable<Parameters<typeof showNotification>[2]>, 'autoClose'>) => {
    showNotification("error", title, { ...options, autoClose: false });
  }, [showNotification]);

  const showWarning = React.useCallback((title: string, options?: Omit<NonNullable<Parameters<typeof showNotification>[2]>, 'autoClose'>) => {
    showNotification("warning", title, { ...options, autoClose: true });
  }, [showNotification]);

  const showInfo = React.useCallback((title: string, options?: Omit<NonNullable<Parameters<typeof showNotification>[2]>, 'autoClose'>) => {
    showNotification("info", title, { ...options, autoClose: true });
  }, [showNotification]);

  const value: NotificationContextType = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationModal
        isOpen={notification.isOpen}
        onClose={hideNotification}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        details={notification.details}
        actionText={notification.actionText}
        onAction={notification.onAction}
        autoClose={notification.autoClose}
      />
    </NotificationContext.Provider>
  );
}