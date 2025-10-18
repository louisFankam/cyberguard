import * as React from "react";
import { useState } from "react";
import { Link, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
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
  FileText,
  Shield,
  CheckCircle,
  AlertTriangle,
  XCircle,
  BarChart3,
  Calendar,
  Clock,
  TrendingUp,
  Filter,
  Eye,
  Download,
  Globe
} from "lucide-react";

export default function ReportsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("completed_at");
  const isMobile = useIsMobile();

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

  // Filtrer uniquement les scans complétés avec des rapports
  const completedScans = scans.filter((scan: Scan) => scan.status === "completed");

  // Filtrer et trier les rapports
  const filteredReports = completedScans
    .filter((scan: Scan) => {
      const matchesSearch = scan.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           scan.url.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    })
    .sort((a: Scan, b: Scan) => {
      switch (sortBy) {
        case "completed_at":
          return new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime();
        case "name":
          return (a.name || a.url).localeCompare(b.name || b.url);
        case "score":
          return (b.score || 0) - (a.score || 0);
        case "url":
          return a.url.localeCompare(b.url);
        default:
          return 0;
      }
    });

  const getScoreColor = (score: number | undefined) => {
    if (!score) return "text-gray-500";
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    if (score >= 50) return "text-orange-500";
    return "text-red-500";
  };

  const getScoreBadge = (score: number | undefined) => {
    if (!score) return { label: "N/A", className: "bg-gray-500/10 text-gray-500" };

    if (score >= 90) return { label: "Excellent", className: "bg-green-500/10 text-green-500" };
    if (score >= 80) return { label: "Bon", className: "bg-blue-500/10 text-blue-500" };
    if (score >= 70) return { label: "Moyen", className: "bg-yellow-500/10 text-yellow-500" };
    if (score >= 50) return { label: "Faible", className: "bg-orange-500/10 text-orange-500" };
    return { label: "Critique", className: "bg-red-500/10 text-red-500" };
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

  const calculateDuration = (scan: Scan) => {
    if (!scan.created_at || !scan.completed_at) return "N/A";
    const duration = Math.round((new Date(scan.completed_at).getTime() - new Date(scan.created_at).getTime()) / 60000);
    return `${duration} min`;
  };

  const stats = {
    totalReports: completedScans.length,
    excellentScores: completedScans.filter((scan: Scan) => (scan.score || 0) >= 90).length,
    goodScores: completedScans.filter((scan: Scan) => (scan.score || 0) >= 70 && (scan.score || 0) < 90).length,
    criticalScores: completedScans.filter((scan: Scan) => (scan.score || 0) < 50).length,
    avgScore: completedScans.reduce((acc: number, scan: Scan) => acc + (scan.score || 0), 0) / completedScans.length || 0
  };

  const handleExportAllReports = () => {
    toast({
      title: "Export des Rapports",
      description: "L'export de tous les rapports sera implémenté prochainement.",
    });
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
                <h1 className="text-3xl font-bold mb-2">Rapports de Sécurité</h1>
                <p className="text-muted-foreground">
                  Consultez et analysez tous vos rapports d'analyse de sécurité
                </p>
              </div>
              <div className="flex gap-3 mt-4 sm:mt-0">
                <Button
                  variant="outline"
                  onClick={handleExportAllReports}
                  disabled={completedScans.length === 0}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Tout Exporter
                </Button>
                <Link href="/scan/new">
                  <Button className="glow-orange">
                    <Shield className="h-4 w-4 mr-2" />
                    Nouvelle Analyse
                  </Button>
                </Link>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Rapports</p>
                      <p className="text-2xl font-bold">{stats.totalReports}</p>
                    </div>
                    <FileText className="h-8 w-8 text-primary opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Scores Excellents</p>
                      <p className="text-2xl font-bold text-green-500">{stats.excellentScores}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500 opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Scores Bons</p>
                      <p className="text-2xl font-bold text-blue-500">{stats.goodScores}</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-blue-500 opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Scores Critiques</p>
                      <p className="text-2xl font-bold text-red-500">{stats.criticalScores}</p>
                    </div>
                    <XCircle className="h-8 w-8 text-red-500 opacity-80" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Score Moyen</p>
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
                        placeholder="Rechercher des rapports par nom ou URL..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    >
                      <option value="completed_at">Date d'achèvement</option>
                      <option value="score">Score de sécurité</option>
                      <option value="name">Nom</option>
                      <option value="url">URL</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reports List */}
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredReports.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Aucun rapport trouvé</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchTerm
                      ? "Essayez d'ajuster vos termes de recherche."
                      : "Aucune analyse n'a été complétée. Lancez votre première analyse pour générer un rapport."}
                  </p>
                  {!searchTerm && (
                    <Link href="/scan/new">
                      <Button>
                        <Shield className="h-4 w-4 mr-2" />
                        Lancer une Analyse
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredReports.map((scan: Scan) => {
                  const scoreBadge = getScoreBadge(scan.score);
                  return (
                    <Card key={scan.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          {/* Main Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold truncate">
                                {scan.name || "Analyse de Sécurité"}
                              </h3>
                              <Badge variant="outline" className={scoreBadge.className}>
                                {scoreBadge.label}
                              </Badge>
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
                                  {formatDate(scan.completed_at?.toString())}
                                </span>
                              </div>

                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">
                                  Durée: {calculateDuration(scan)}
                                </span>
                              </div>

                              <div className="flex items-center gap-1">
                                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                <span className={`font-medium ${getScoreColor(scan.score)}`}>
                                  Score: {scan.score}/100
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2">
                            <Link href={`/scan/${scan.id}/report`}>
                              <Button size="sm">
                                <Eye className="h-4 w-4 mr-2" />
                                Voir le Rapport
                              </Button>
                            </Link>

                            <Button variant="outline" size="sm">
                              <Download className="h-4 w-4 mr-2" />
                              Exporter
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}