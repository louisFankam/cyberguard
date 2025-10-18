import * as React from 'react';
import { useState, useEffect, useRef } from 'react';

interface Notification {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
}

interface UseNotificationReturn {
  notifications: Notification[];
  toast: (notification: Omit<Notification, 'id'>) => void;
  dismiss: (id: string) => void;
}

let notificationCount = 0;

export function useNotification(): UseNotificationReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const timeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const toast = (notification: Omit<Notification, 'id'>) => {
    const id = `notification-${++notificationCount}`;
    const newNotification = {
      ...notification,
      id,
      duration: notification.duration ?? 5000
    };

    setNotifications(prev => [...prev, newNotification]);

    // Auto-dismiss after duration
    if (newNotification.duration > 0) {
      const timeout = setTimeout(() => {
        dismiss(id);
        timeoutsRef.current.delete(id);
      }, newNotification.duration);

      timeoutsRef.current.set(id, timeout);
    }
  };

  const dismiss = (id: string) => {
    // Clear timeout if exists
    const timeout = timeoutsRef.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeoutsRef.current.delete(id);
    }

    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      timeoutsRef.current.clear();
    };
  }, []);

  return {
    notifications,
    toast,
    dismiss
  };
}

export function useToast() {
  const { toast } = useNotification();
  return { toast };
}