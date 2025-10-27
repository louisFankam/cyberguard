import * as React from "react";
import { CheckCircle, XCircle, AlertCircle, Info, X } from "lucide-react";
import { Modal } from "./modal";
import { Button } from "./button";

export type NotificationType = "success" | "error" | "warning" | "info";

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: NotificationType;
  title: string;
  message?: string;
  details?: string;
  actionText?: string;
  onAction?: () => void;
  autoClose?: boolean;
  autoCloseDelay?: number;
}

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
};

const colors = {
  success: "text-green-600 bg-green-100",
  error: "text-red-600 bg-red-100",
  warning: "text-yellow-600 bg-yellow-100",
  info: "text-blue-600 bg-blue-100",
};

export function NotificationModal({
  isOpen,
  onClose,
  type,
  title,
  message,
  details,
  actionText,
  onAction,
  autoClose = true,
  autoCloseDelay = 3000,
}: NotificationModalProps) {
  const Icon = icons[type];
  const [countdown, setCountdown] = React.useState(autoCloseDelay / 1000);

  React.useEffect(() => {
    if (isOpen && autoClose) {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseDelay);

      const countdownTimer = setInterval(() => {
        setCountdown((prev) => Math.max(0, prev - 1));
      }, 1000);

      return () => {
        clearTimeout(timer);
        clearInterval(countdownTimer);
      };
    }
  }, [isOpen, autoClose, autoCloseDelay, onClose]);

  React.useEffect(() => {
    if (isOpen) {
      setCountdown(autoCloseDelay / 1000);
    }
  }, [isOpen, autoCloseDelay]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      className="text-center"
      showCloseButton={false}
    >
      <div className="flex flex-col items-center space-y-4">
        {/* Icon */}
        <div className={`p-3 rounded-full ${colors[type]}`}>
          <Icon className="h-8 w-8" />
        </div>

        {/* Title */}
        <h3 className="text-lg font-semibold text-foreground">
          {title}
        </h3>

        {/* Message */}
        {message && (
          <p className="text-muted-foreground">
            {message}
          </p>
        )}

        {/* Details */}
        {details && (
          <div className="text-left bg-muted p-3 rounded-md text-sm text-muted-foreground">
            {details}
          </div>
        )}

        {/* Action button */}
        {actionText && onAction && (
          <Button onClick={onAction} className="w-full">
            {actionText}
          </Button>
        )}

        {/* Close button */}
        <Button
          variant="outline"
          onClick={onClose}
          className="w-full"
        >
          {autoClose && countdown > 0 ? `Fermer (${countdown}s)` : "Fermer"}
        </Button>
      </div>
    </Modal>
  );
}