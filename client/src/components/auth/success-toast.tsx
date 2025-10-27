import * as React from "react";
import { CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SuccessToastProps {
  message: string;
  onClose?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export default function SuccessToast({ message, onClose, action }: SuccessToastProps) {
  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right-full duration-300">
      <div className="bg-green-50 border border-green-200 rounded-lg shadow-lg p-4 min-w-[320px] max-w-md">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-medium text-green-800">
              {message}
            </p>
            {action && (
              <div className="mt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={action.onClick}
                  className="text-green-700 border-green-300 hover:bg-green-100"
                >
                  {action.label}
                </Button>
              </div>
            )}
          </div>
          {onClose && (
            <div className="ml-4 flex-shrink-0">
              <button
                onClick={onClose}
                className="inline-flex text-green-400 hover:text-green-600 focus:outline-none focus:text-green-600 transition-colors"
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