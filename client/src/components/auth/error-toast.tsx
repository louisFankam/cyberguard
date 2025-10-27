import * as React from "react";
import { AlertCircle, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorToastProps {
  message: string;
  onClose?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
  retry?: {
    label: string;
    onClick: () => void;
  };
}

export default function ErrorToast({ message, onClose, action, retry }: ErrorToastProps) {
  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right-full duration-300">
      <div className="bg-red-50 border border-red-200 rounded-lg shadow-lg p-4 min-w-[320px] max-w-md">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <AlertCircle className="h-6 w-6 text-red-500" />
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-medium text-red-800">
              {message}
            </p>
            <div className="mt-3 flex gap-2">
              {retry && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={retry.onClick}
                  className="text-red-700 border-red-300 hover:bg-red-100"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  {retry.label}
                </Button>
              )}
              {action && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={action.onClick}
                  className="text-red-700 border-red-300 hover:bg-red-100"
                >
                  {action.label}
                </Button>
              )}
            </div>
          </div>
          {onClose && (
            <div className="ml-4 flex-shrink-0">
              <button
                onClick={onClose}
                className="inline-flex text-red-400 hover:text-red-600 focus:outline-none focus:text-red-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}