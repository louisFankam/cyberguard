import * as React from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Shield, Home, Plus, List, FileText, Settings, Users, LogOut, Key, Activity, AlertTriangle, CreditCard } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

interface SidebarProps {
  className?: string;
  collapsed?: boolean;
}

export default function Sidebar({ className, collapsed = false }: SidebarProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const navigation = user?.role === 'admin' ? [] : [
    { name: "Tableau de Bord", href: "/dashboard", icon: Home },
    { name: "Nouvelle Analyse", href: "/scan/new", icon: Plus },
    { name: "Mes Analyses", href: "/my-scans", icon: List },
    { name: "Rapports", href: "/reports", icon: FileText },
    { name: "Paramètres", href: "/settings", icon: Settings },
  ];

  // Navigation admin seulement si l'utilisateur est admin
  const adminNavigation = user?.role === 'admin' ? [
    { name: "Dashboard", href: "/admin", icon: Activity },
    { name: "Clés API", href: "/admin/api-keys", icon: Key },
    { name: "Utilisateurs", href: "/admin/users", icon: Users },
    { name: "Plans", href: "/admin/plans", icon: CreditCard },
    { name: "Logs", href: "/admin/logs", icon: AlertTriangle }
  ] : [];

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className={cn("flex flex-col h-full bg-card border-r border-gray-800", className)}>
      {/* Logo */}
      <div className={cn(
        "flex items-center p-4 border-b border-gray-800",
        collapsed ? "justify-center" : "space-x-2"
      )}>
        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary rounded-lg flex items-center justify-center">
          <Shield className={cn(
            "text-primary-foreground",
            collapsed ? "h-4 w-4" : "h-6 w-6"
          )} />
        </div>
        {!collapsed && (
          <span className="text-sm sm:text-lg font-bold gradient-text hidden sm:block">
            CyberGuard AI
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className={cn(
        "flex-1 overflow-y-auto",
        collapsed ? "px-2 py-6 space-y-2" : "px-4 py-6 space-y-1"
      )}>
        {/* Navigation normale */}
        {navigation.map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link key={item.name} href={item.href}>
              <a
                className={cn(
                  "flex items-center rounded-lg font-medium transition-colors",
                  collapsed
                    ? "justify-center p-3"
                    : "space-x-3 px-4 py-3",
                  isActive
                    ? "nav-active text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
                title={collapsed ? item.name : undefined}
                data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <item.icon className={cn(
                  collapsed ? "h-5 w-5" : "h-5 w-5"
                )} />
                {!collapsed && <span>{item.name}</span>}
              </a>
            </Link>
          );
        })}

        {/* Navigation admin */}
        {adminNavigation.map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link key={item.name} href={item.href}>
              <a
                className={cn(
                  "flex items-center rounded-lg font-medium transition-colors border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800",
                  collapsed
                    ? "justify-center p-3"
                    : "space-x-3 px-4 py-3",
                  isActive
                    ? "nav-active text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/40"
                    : "text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30"
                )}
                title={collapsed ? item.name : undefined}
                data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <item.icon className={cn(
                  collapsed ? "h-5 w-5" : "h-5 w-5"
                )} />
                {!collapsed && <span>{item.name}</span>}
              </a>
            </Link>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className={cn("border-t border-gray-800", collapsed ? "p-2" : "p-4")}>
        {user && !collapsed && (
          <div className="flex items-center space-x-3 px-4 py-3 mb-2 rounded-lg bg-background">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-xs sm:text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium truncate" data-testid="text-user-name">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate hidden sm:block" data-testid="text-user-email">{user.email}</p>
              <p className="text-xs text-xs text-blue-500 truncate font-bold">
                {user.role === 'admin' ? 'Administrateur' :
                 user.role === 'analyst' ? 'Analyste Sécurité' :
                 user.role === 'premium' ? 'Premium' : 'Membre'}
              </p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          className={cn(
            "text-destructive hover:bg-destructive/10 hover:text-destructive",
            collapsed ? "w-auto justify-center p-3" : "w-full justify-start"
          )}
          onClick={handleLogout}
          title={collapsed ? "Déconnexion" : undefined}
          data-testid="button-logout"
        >
          <LogOut className={cn(
            collapsed ? "h-5 w-5" : "h-5 w-5",
            !collapsed && "mr-3"
          )} />
          {!collapsed && <span>Déconnexion</span>}
        </Button>
      </div>
    </div>
  );
}
