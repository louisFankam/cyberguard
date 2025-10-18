import * as React from "react";
import { Button } from "@/components/ui/button";
import { Shield, Menu } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface HeaderProps {
  onMenuClick?: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const isMobile = useIsMobile();

  if (!isMobile) return null;

  return (
    <header className="bg-card border-b border-gray-800">
      <div className="flex items-center justify-between p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden"
          data-testid="button-mobile-menu"
        >
          <Menu className="h-6 w-6" />
        </Button>
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold gradient-text">CyberGuard AI</span>
        </div>
        <div className="w-10"></div>
      </div>
    </header>
  );
}
