import * as React from "react";
import { useState, useEffect } from "react";
import { Redirect } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useResponsive } from "@/hooks/use-responsive";
import {
  Shield,
  Activity,
  TrendingUp,
  AlertTriangle,
  Users,
  RefreshCw
} from "lucide-react";

interface AdminStats {
  totalUsers: number;
  totalScans: number;
  activeUsers: number;
  scansToday: number;
  claudeApiCalls: number;
  claudeApiCosts: number;
  errorRate: number;
}

interface AdminLog {
  id: string;
  action: string;
  createdAt: string;
  details: any;
}

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Vérifier si l'utilisateur est admin
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      window.location.href = '/dashboard';
      return;
    }
    loadAdminData();
  }, [isAdmin]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/dashboard', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
        setLogs(data.logs.slice(0, 10));
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (action: string) => {
    const labels: { [key: string]: string } = {
      'admin_access': 'Accès admin',
      'api_access': 'Accès API',
      'user_updated': 'Utilisateur modifié',
      'user_activated': 'Utilisateur activé',
      'user_deactivated': 'Utilisateur désactivé',
      'config_updated': 'Configuration mise à jour',
      'scan_cancelled': 'Scan annulé',
      'login': 'Connexion',
      'logout': 'Déconnexion',
      'scan_created': 'Scan créé',
      'scan_completed': 'Scan terminé'
    };
    return labels[action] || action;
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!isAdmin) {
    return <div>Accès non autorisé</div>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className={`
        ${isMobile ? 'fixed inset-y-0 left-0 z-40 w-64' : isTablet ? 'w-20' : 'w-64'}
        ${isMobile && !sidebarOpen ? 'transform -translate-x-full' : 'transform translate-x-0'}
        transition-transform duration-300 ease-in-out
      `}>
        <Sidebar collapsed={isTablet} />
      </div>

      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Tableau de Bord Admin</h1>
                  <p className="text-muted-foreground">
                    Vue d'ensemble de votre application CyberGuard AI
                  </p>
                </div>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Utilisateurs totaux</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.activeUsers || 0} actifs
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Scans aujourd'hui</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.scansToday || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.totalScans || 0} au total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Appels API Claude</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.claudeApiCalls || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    ${stats?.claudeApiCosts || 0} en coûts
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taux d'erreur</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(stats?.errorRate || 0).toFixed(1)}%</div>
                  <p className="text-xs text-muted-foreground">
                    Dernières 24h
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Activité récente</CardTitle>
                <Button variant="outline" onClick={loadAdminData}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {logs.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">Aucune activité récente</p>
                  ) : (
                    logs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div>
                          <p className="font-medium">{getActionLabel(log.action)}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString('fr-FR')}
                          </p>
                        </div>
                        <Badge variant="outline">
                          {log.action}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}