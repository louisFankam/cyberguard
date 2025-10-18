import * as React from "react";
import { useState } from "react";
import { Link, Redirect } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-notification";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useIsMobile } from "@/hooks/use-mobile";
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
  BarChart3,
  Calendar,
  Clock,
  Shield,
  TrendingUp,
  Filter,
  Eye,
  Trash2,
  Download
} from "lucide-react";

export default function MyScansPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const isMobile = useIsMobile();

  const { data: scans = [], isLoading } = useQuery<Scan[]>({
    queryKey: ["/api/scans"],
    enabled: !!user,
  });

  const deleteScanMutation = useMutation({
    mutationFn: async (scanId: string) => {
      const response = await fetch(`/api/scans/${scanId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete scan");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Scan supprimé",
        description: "L'analyse a été supprimée avec succès.",
      });
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["/api/scans"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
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

  // Filtrer les scans
  const filteredScans = scans
    .filter((scan: Scan) => {
      const matchesSearch = scan.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           scan.url.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || scan.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a: Scan, b: Scan) => {
      switch (sortBy) {
        case "created_at":
          return new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime();
        case "name":
          return (a.name || a.url).localeCompare(b.name || b.url);
        case "status":
          return a.status.localeCompare(b.status);
        case "score":
          return (b.score || 0) - (a.score || 0);
        default:
          return 0;
      }
    });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "running":
        return <Activity className="h-4 w-4 text-blue-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { label: string; className: string }> = {
      completed: { label: "Terminée", className: "bg-green-500/10 text-green-500 border-green-500/20" },
      running: { label: "En Cours", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
      failed: { label: "Échouée", className: "bg-red-500/10 text-red-500 border-red-500/20" },
      pending: { label: "En Attente", className: "bg-gray-500/10 text-gray-500 border-gray-500/20" }
    };
    
    const variant = variants[status] || variants.pending;
    return (
      <Badge variant="outline" className={variant.className}>
        {getStatusIcon(status)}
        <span className="ml-1">{variant.label}</span>
      </Badge>
    );
  };

  const getScoreColor = (score: number | undefined) => {
    if (!score) return "text-gray-500";
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDeleteScan = (scanId: string, scanName: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer l'analyse "${scanName}" ? Cette action ne peut pas être annulée.`)) {
      deleteScanMutation.mutate(scanId);
    }
  };

  const stats = {
    totalScans: scans.length,
    completed: scans.filter((scan: Scan) => scan.status === "completed").length,
    running: scans.filter((scan: Scan) => scan.status === "running").length,
    failed: scans.filter((scan: Scan) => scan.status === "failed").length,
    avgScore: scans.filter((scan: Scan) => scan.score).reduce((acc: number, scan: Scan) => acc + (scan.score || 0), 0) / scans.filter((scan: Scan) => scan.score).length || 0
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">Mes Analyses</h1>
                <p className="text-muted-foreground">
                  Surveillez et gérez vos analyses de sécurité
                </p>
              </div>
              <Link href="/new-scan">
                <Button className="glow-orange mt-4 sm:mt-0">
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle Analyse
                </Button>
              </Link>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total des analyses</p>
                      <p className="text-2xl font-bold">{stats.totalScans}</p>
                    </div>
                    <Shield className="h-8 w-8 text-primary opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-2xl font-bold text-green-500">{stats.completed}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500 opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Running</p>
                      <p className="text-2xl font-bold text-blue-500">{stats.running}</p>
                    </div>
                    <Activity className="h-8 w-8 text-blue-500 opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Score moyen</p>
                      <p className={`text-2xl font-bold ${getScoreColor(stats.avgScore)}`}>
                        {stats.avgScore > 0 ? Math.round(stats.avgScore) : 'N/A'}
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-primary opacity-80" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card className="mb-6">
              <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        placeholder="Rechercher des analyses par nom ou URL..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    >
                      <option value="all">Tous les statuts</option>
                      <option value="completed">Terminées</option>
                      <option value="running">En cours</option>
                      <option value="failed">Échouées</option>
                      <option value="pending">En attente</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    >
                      <option value="created_at">Date</option>
                      <option value="name">Nom</option>
                      <option value="status">Statut</option>
                      <option value="score">Score</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Scans List */}
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredScans.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Aucune analyse trouvée</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchTerm || statusFilter !== "all"
                      ? "Essayez d'ajuster vos filtres ou vos termes de recherche."
                      : "Commencez par lancer votre première analyse de sécurité."}
                  </p>
                  <Link href="/new-scan">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Analyse
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredScans.map((scan: Scan) => (
                  <Card key={scan.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        {/* Main Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold truncate">
                              {scan.name || scan.url}
                            </h3>
                            {getStatusBadge(scan.status)}
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                            <Globe className="h-4 w-4" />
                            <span className="truncate">{scan.url}</span>
                            <span className="text-xs">•</span>
                            <Badge variant="outline" className="text-xs">
                              {scan.depth}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">
                                {formatDate(scan.created_at?.toString())}
                              </span>
                            </div>
                            
                            {scan.score && (
                              <div className="flex items-center gap-1">
                                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                <span className={`font-medium ${getScoreColor(scan.score)}`}>
                                  Score de sécurité: {scan.score}/100
                                </span>
                              </div>
                            )}

                            {scan.status === "running" && scan.progress && (
                              <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-blue-500" />
                                <span className="text-blue-500">
                                  {scan.progress}% terminé
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {scan.status === "completed" && (
                            <>
                              <Link href={`/scan/${scan.id}/report`}>
                                <Button variant="outline" size="sm">
                                  <Eye className="h-4 w-4 mr-2" />
                                  Voir le rapport
                                </Button>
                              </Link>
                              <Button variant="outline" size="sm">
                                <Download className="h-4 w-4 mr-2" />
                                Exporter
                              </Button>
                            </>
                          )}
                          
                          {scan.status === "running" && (
                            <Link href={`/scan/${scan.id}/progress`}>
                              <Button variant="outline" size="sm">
                                <Activity className="h-4 w-4 mr-2" />
                                Surveiller
                              </Button>
                            </Link>
                          )}
                          
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => handleDeleteScan(scan.id, scan.name || scan.url)}
                            disabled={deleteScanMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Progress Bar for Running Scans */}
                      {scan.status === "running" && scan.progress && (
                        <div className="mt-4">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${scan.progress}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}