import * as React from "react";
import { useState } from "react";
import { Link, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useResponsive } from "@/hooks/use-responsive";
import { Scan } from "@shared/schema";
import { 
  Search, 
  Plus, 
  Globe, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Activity,
  FileText,
  BarChart3 
} from "lucide-react";

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isMobile, isTablet, isDesktop } = useResponsive();

  const { data: scans = [], isLoading } = useQuery<Scan[]>({
    queryKey: ["/api/scans"],
    enabled: !!user,
  });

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

  const stats = {
    totalScans: scans.length,
    completed: scans.filter((scan: Scan) => scan.status === "completed").length,
    running: scans.filter((scan: Scan) => scan.status === "running").length,
    issues: scans.filter((scan: Scan) => scan.score && scan.score < 80).length,
  };

  const getStatusBadge = (scan: Scan) => {
    switch (scan.status) {
      case "completed":
        return (
          <Badge variant="secondary" className="bg-green-500/10 text-green-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Terminé
          </Badge>
        );
      case "running":
        return (
          <Badge variant="secondary" className="bg-blue-500/10 text-blue-500">
            <Activity className="h-3 w-3 mr-1 animate-pulse" />
            En cours
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Échoué
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <AlertTriangle className="h-3 w-3 mr-1" />
            En attente
          </Badge>
        );
    }
  };

  const getScoreBadge = (score: number | null) => {
    if (!score) return null;

    if (score >= 80) {
      return (
        <div className="flex flex-col items-center">
          <span className="text-green-500 font-bold text-lg">{score}/100</span>
          <span className="text-xs text-green-500">Sécurisé</span>
        </div>
      );
    } else if (score >= 50) {
      return (
        <div className="flex flex-col items-center">
          <span className="text-yellow-500 font-bold text-lg">{score}/100</span>
          <span className="text-xs text-yellow-500">Attention</span>
        </div>
      );
    } else {
      return (
        <div className="flex flex-col items-center">
          <span className="text-red-500 font-bold text-lg">{score}/100</span>
          <span className="text-xs text-red-500">Action requise</span>
        </div>
      );
    }
  };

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
          {/* Page Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">Tableau de Bord</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Surveillez et gérez vos analyses de sécurité</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">Total</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold mb-1">{stats.totalScans}</div>
                <p className="text-xs sm:text-sm text-muted-foreground">Total des Analyses</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-500" />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">Terminées</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold mb-1">{stats.completed}</div>
                <p className="text-xs sm:text-sm text-muted-foreground">Sites Sécurisés</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-500" />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">En Cours</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold mb-1">{stats.running}</div>
                <p className="text-xs sm:text-sm text-muted-foreground">En Cours</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                    <XCircle className="h-5 w-5 sm:h-6 sm:w-6 text-red-500" />
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline">Problèmes</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold mb-1">{stats.issues}</div>
                <p className="text-xs sm:text-sm text-muted-foreground">Nécessitent une Attention</p>
              </CardContent>
            </Card>
          </div>

          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex-1 w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher des analyses..."
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            <Link href="/scan/new">
              <a>
                <Button className="glow-orange w-full sm:w-auto" data-testid="button-new-scan">
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle Analyse
                </Button>
              </a>
            </Link>
          </div>

          {/* Recent Scans */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Analyses Récentes
                <Link href="/scan/new">
                  <a>
                    <Button size="sm" className="glow-orange">
                      Nouvelle Analyse
                    </Button>
                  </a>
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-16 bg-muted rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : scans.length === 0 ? (
                <div className="text-center py-12">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Aucune analyse pour le moment</h3>
                  <p className="text-muted-foreground mb-4">
                    Commencez à sécuriser votre site web en lançant votre première analyse
                  </p>
                  <Link href="/scan/new">
                    <a>
                      <Button className="glow-orange">
                        <Plus className="h-4 w-4 mr-2" />
                        Lancer la Première Analyse
                      </Button>
                    </a>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="lg:hidden space-y-3 sm:space-y-4">
                    {scans.map((scan: Scan) => (
                      <Card key={scan.id} className="hover:shadow-md transition-all duration-200">
                        <CardContent className="p-3 sm:p-4">
                          {/* Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1 min-w-0 pr-2">
                              <div className="font-medium text-sm sm:text-base mb-1 truncate">
                                {scan.url}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {scan.created_at && new Date(scan.created_at).toLocaleDateString()}
                              </div>
                            </div>
                            <div className="flex-shrink-0">
                              {getStatusBadge(scan)}
                            </div>
                          </div>

                          {/* Progress or Score */}
                          <div className="mb-3">
                            {scan.status === "running" ? (
                              <div>
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-xs text-muted-foreground">Progression</span>
                                  <span className="text-xs font-medium">{scan.progress || 0}%</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                  <div
                                    className="bg-primary h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${scan.progress || 0}%` }}
                                  />
                                </div>
                              </div>
                            ) : scan.score ? (
                              <div className="flex items-center justify-center">
                                {getScoreBadge(scan.score)}
                              </div>
                            ) : null}
                          </div>

                          {/* Actions */}
                          <div className="flex justify-end">
                            {scan.status === "running" && (
                              <Link href={`/scan/${scan.id}/progress`}>
                                <a>
                                  <Button size="sm" variant="outline" className="text-xs" data-testid={`button-progress-${scan.id}`}>
                                    Voir la progression
                                  </Button>
                                </a>
                              </Link>
                            )}
                            {scan.status === "completed" && (
                              <div className="flex space-x-2">
                                <Link href={`/scan/${scan.id}/report`}>
                                  <a>
                                    <Button size="sm" variant="outline" className="text-xs" data-testid={`button-report-${scan.id}`}>
                                      <FileText className="h-3 w-3 mr-1" />
                                      Rapport
                                    </Button>
                                  </a>
                                </Link>
                                <Button size="sm" variant="outline" className="text-xs" onClick={() => window.open(`/api/scans/${scan.id}/pdf`, '_blank')}>
                                  PDF
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Tablet Card View */}
                  <div className="hidden lg:block xl:hidden space-y-3">
                    {scans.map((scan: Scan) => (
                      <Card key={scan.id} className="hover:shadow-md transition-all duration-200">
                        <CardContent className="p-4">
                          <div className="grid grid-cols-12 gap-4 items-center">
                            {/* URL and Name */}
                            <div className="col-span-5 min-w-0">
                              <div className="flex items-center space-x-2">
                                <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <div className="min-w-0">
                                  <div className="font-medium text-sm truncate">{scan.url}</div>
                                  <div className="text-xs text-muted-foreground truncate">{scan.name || "Analyse sans nom"}</div>
                                </div>
                              </div>
                            </div>

                            {/* Date */}
                            <div className="col-span-2">
                              <div className="text-sm text-muted-foreground">
                                {scan.created_at && new Date(scan.created_at).toLocaleDateString()}
                              </div>
                            </div>

                            {/* Status */}
                            <div className="col-span-2">
                              {getStatusBadge(scan)}
                            </div>

                            {/* Score/Progress */}
                            <div className="col-span-2">
                              {scan.status === "running" ? (
                                <div className="w-full">
                                  <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs text-muted-foreground hidden sm:inline">Progression</span>
                                    <span className="text-xs font-medium">{scan.progress || 0}%</span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-1.5">
                                    <div
                                      className="bg-primary h-1.5 rounded-full transition-all duration-300"
                                      style={{ width: `${scan.progress || 0}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="text-center">
                                  {scan.score && (
                                    <div className={`text-lg font-bold ${
                                      scan.score >= 80 ? 'text-green-500' :
                                      scan.score >= 50 ? 'text-yellow-500' : 'text-red-500'
                                    }`}>
                                      {scan.score}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="col-span-1 text-right">
                              {scan.status === "running" && (
                                <Link href={`/scan/${scan.id}/progress`}>
                                  <a>
                                    <Button size="sm" variant="outline" className="text-xs" data-testid={`button-progress-${scan.id}`}>
                                      Voir
                                    </Button>
                                  </a>
                                </Link>
                              )}
                              {scan.status === "completed" && (
                                <div className="flex space-x-1 justify-end">
                                  <Link href={`/scan/${scan.id}/report`}>
                                    <a>
                                      <Button size="sm" variant="outline" className="text-xs" data-testid={`button-report-${scan.id}`}>
                                        <FileText className="h-3 w-3" />
                                      </Button>
                                    </a>
                                  </Link>
                                  <Button size="sm" variant="outline" className="text-xs" onClick={() => window.open(`/api/scans/${scan.id}/pdf`, '_blank')}>
                                    PDF
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Desktop Table View */}
                  <div hidden xl:block className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Site Web</th>
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Date</th>
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Statut</th>
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Score</th>
                          <th className="text-right px-6 py-3 text-sm font-semibold text-muted-foreground">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {scans.map((scan: Scan) => (
                          <tr key={scan.id} className="hover:bg-muted/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <Globe className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <div className="font-medium">{scan.url}</div>
                                  <div className="text-sm text-muted-foreground">{scan.name || "Analyse sans nom"}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-muted-foreground">
                              {scan.created_at && new Date(scan.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              {getStatusBadge(scan)}
                            </td>
                            <td className="px-6 py-4">
                              {scan.status === "running" ? (
                                <div className="w-20">
                                  <div className="w-full bg-muted rounded-full h-2">
                                    <div 
                                      className="bg-primary h-2 rounded-full transition-all duration-300"
                                      style={{ width: `${scan.progress || 0}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-muted-foreground">{scan.progress || 0}%</span>
                                </div>
                              ) : (
                                getScoreBadge(scan.score || null)
                              )}
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              {scan.status === "running" && (
                                <Link href={`/scan/${scan.id}/progress`}>
                                  <a>
                                    <Button size="sm" variant="outline" data-testid={`button-progress-${scan.id}`}>
                                      Voir la Progression
                                    </Button>
                                  </a>
                                </Link>
                              )}
                              {scan.status === "completed" && (
                                <Link href={`/scan/${scan.id}/report`}>
                                  <a>
                                    <Button size="sm" variant="outline" data-testid={`button-report-${scan.id}`}>
                                      <FileText className="h-3 w-3 mr-1" />
                                      Voir le Rapport
                                    </Button>
                                  </a>
                                </Link>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
