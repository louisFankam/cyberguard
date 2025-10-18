import * as React from 'react';
import { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useNotification } from '@/hooks/use-notification';

export function NotificationDisplay() {
  const { notifications, dismiss } = useNotification();

  useEffect(() => {
    // Add global styles for notifications
    const style = document.createElement('style');
    style.textContent = `
      .notification-enter {
        animation: slideIn 0.3s ease-out;
      }
      
      .notification-exit {
        animation: slideOut 0.3s ease-in;
      }
      
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const getIcon = (variant: string = 'default') => {
    switch (variant) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'destructive':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getBackgroundClass = (variant: string = 'default') => {
    switch (variant) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'destructive':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`
            notification-enter
            flex items-start gap-3 p-4 rounded-lg border shadow-lg max-w-sm
            ${getBackgroundClass(notification.variant)}
          `}
        >
          {getIcon(notification.variant || 'default')}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{notification.title}</p>
            {notification.description && (
              <p className="text-sm mt-1 opacity-90">{notification.description}</p>
            )}
          </div>
          <button
            onClick={() => dismiss(notification.id)}
            className="flex-shrink-0 p-1 rounded-md hover:bg-black/10 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}