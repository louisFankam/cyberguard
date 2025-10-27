import * as React from "react";
import { useState } from "react";
import { Link, Redirect, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import VulnerabilityCard from "@/components/scan/vulnerability-card";
import { useIsMobile } from "@/hooks/use-mobile";
import { Scan, VulnerabilityFinding } from "@shared/schema";
import {
  getScoreColor,
  getScoreLabel,
  getScoreBadge,
  getSecurityLevel,
  getScoreExplanation,
  getIconComponent
} from "@/lib/score-utils";
import {
  ArrowLeft,
  Download,
  FileText,
  BarChart3,
  Shield,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Plus,
  Clock,
  TrendingUp,
  Calendar,
  Info,
  Target,
  Zap,
  ShieldCheck,
  AlertCircle,
  CheckSquare,
  XSquare,
  List,
  ChevronRight
} from "lucide-react";

export default function ScanReportPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [match, params] = useRoute("/scan/:id/report");
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const scanId = params?.id;

  const { data: scan, isLoading: scanLoading } = useQuery<Scan>({
    queryKey: ["/api/scans", scanId],
    enabled: !!scanId && !!user,
  });

  const { data: findings = [], isLoading: findingsLoading } = useQuery<VulnerabilityFinding[]>({
    queryKey: ["/api/scans", scanId, "findings"],
    enabled: !!scanId && !!user,
  });

  if (authLoading || scanLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!match || !scan || scan.status !== "completed") {
    return <Redirect to="/dashboard" />;
  }

  const handleExportPDF = async () => {
    if (!scanId) {
      toast({
        title: "Erreur",
        description: "ID de scan non trouvé",
        variant: "destructive",
      });
      return;
    }

    try {
      // Show loading toast
      const loadingToast = toast({
        title: "Génération du PDF",
        description: "Le rapport PDF est en cours de génération...",
      });

      // Fetch PDF from server
      const response = await fetch(`/api/scans/${scanId}/pdf`, {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to generate PDF");
      }

      // Get PDF blob
      const pdfBlob = await response.blob();

      // Create download link
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cyberguard-report-${scan.url.replace(/[^a-z0-9]/gi, '-')}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Show success toast
      toast({
        title: "PDF Généré",
        description: "Le rapport PDF professionnel a été téléchargé avec succès.",
      });
    } catch (error: any) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Erreur",
        description: error.message || "Échec de la génération du PDF",
        variant: "destructive",
      });
    }
  };

  const handleExportJSON = () => {
    const reportData = {
      scan,
      findings,
      exportedAt: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `security-report-${scan.url.replace(/[^a-z0-9]/gi, '-')}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Rapport Exporté",
      description: "Le rapport JSON a été téléchargé avec succès.",
    });
  };

  const severityCounts = {
    critical: findings.filter(f => f.severity === "critical").length,
    high: findings.filter(f => f.severity === "high").length,
    medium: findings.filter(f => f.severity === "medium").length,
    low: findings.filter(f => f.severity === "low").length,
  };

  const failedFindings = findings.filter(f => f.status === "failed");
  const passedFindings = findings.filter(f => f.status === "passed");

  // Utiliser les fonctions utilitaires unifiées
  const scoreBadge = getScoreBadge(scan.score || 0);
  const securityLevel = getSecurityLevel(scan.score || 0);
  const scoreExplanation = getScoreExplanation();

  // Composant pour afficher l'icône appropriée
  const ScoreIcon = ({ iconName, className = "h-4 w-4" }: { iconName: string; className?: string }) => {
    switch (iconName) {
      case 'shield-check':
        return <ShieldCheck className={className} />;
      case 'check-circle':
        return <CheckCircle className={className} />;
      case 'alert-triangle':
        return <AlertTriangle className={className} />;
      case 'x-circle':
        return <XCircle className={className} />;
      case 'clock':
        return <Clock className={className} />;
      default:
        return <Info className={className} />;
    }
  };

  // Composant Badge avec icône
  const IconBadge = ({ score, className = "" }: { score: number | null | undefined; className?: string }) => {
    if (!score && score !== 0) {
      return (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${className}`}>
          <Clock className="h-3 w-3 mr-1" />
          N/A
        </span>
      );
    }

    const badge = getScoreBadge(score);
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${badge.bgColor} ${badge.color} ${className}`}>
        <ScoreIcon iconName={badge.icon} className="h-3 w-3 mr-1" />
        {securityLevel}
      </span>
    );
  };

  const checklist = [
    {
      id: "ssl-renewal",
      title: "Renouveler les certificats SSL/TLS",
      priority: "Élevée",
      estimatedTime: "1h",
      completed: false,
    },
    {
      id: "security-headers",
      title: "Configurer les en-têtes HTTP de sécurité",
      priority: "Moyenne",
      estimatedTime: "2h",
      completed: false,
    },
    {
      id: "update-dependencies",
      title: "Mettre à jour les dépendances JavaScript",
      priority: "Moyenne",
      estimatedTime: "4h",
      completed: false,
    },
    {
      id: "implement-csp",
      title: "Implémenter une politique de sécurité de contenu",
      priority: "Moyenne",
      estimatedTime: "3h",
      completed: false,
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className={`
        ${isMobile ? 'fixed inset-y-0 left-0 z-40 w-64' : 'w-64'}
        ${isMobile && !sidebarOpen ? 'transform -translate-x-full' : 'transform translate-x-0'}
        transition-transform duration-300 ease-in-out
      `}>
        <Sidebar />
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
        
        <main className="flex-1 overflow-y-auto bg-background">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center text-sm text-muted-foreground mb-2">
                <Link href="/dashboard">
                  <a className="hover:text-foreground transition-colors" data-testid="link-dashboard">
                    Tableau de Bord
                  </a>
                </Link>
                <span className="mx-2">→</span>
                <span>Rapport de Sécurité</span>
              </div>
              
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Rapport d'Analyse de Sécurité</h1>
                  <p className="text-muted-foreground font-mono text-sm" data-testid="text-scan-url">
                    {scan.url}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button 
                    variant="outline"
                    onClick={handleExportJSON}
                    data-testid="button-export-json"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    JSON
                  </Button>
                  <Button 
                    onClick={handleExportPDF}
                    className="glow-orange"
                    data-testid="button-export-pdf"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {scan.completed_at && new Date(scan.completed_at).toLocaleString()}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Durée: {scan.created_at && scan.completed_at &&
                    `${Math.round((new Date(scan.completed_at).getTime() - new Date(scan.created_at).getTime()) / 60000)} min`
                  }
                </span>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-2">Score de Sécurité</p>
                  <p className={`text-4xl font-bold ${getScoreColor(scan.score || 0)}`} data-testid="text-overall-score">
                    {scan.score}<span className="text-lg">/100</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {getScoreLabel(scan.score || 0)}
                  </p>
                  <div className="mt-2">
                    <div className="text-xs text-muted-foreground">
                      <div className="flex items-center space-x-1 mb-1">
                        <div className={`w-2 h-2 rounded-full ${scan.score && scan.score >= 80 ? 'bg-green-500' : scan.score && scan.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                        <span>{scan.score && scan.score >= 80 ? 'Sécurisé' : scan.score && scan.score >= 50 ? 'Attention requise' : 'Action immédiate requise'}</span>
                      </div>
                      <p className="text-xs">
                        Basé sur les vulnérabilités trouvées et leur sévérité
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-2">Problèmes Critiques</p>
                  <p className="text-4xl font-bold text-red-500" data-testid="text-critical-count">
                    {severityCounts.critical}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-2">Haute Priorité</p>
                  <p className="text-4xl font-bold text-yellow-500" data-testid="text-high-count">
                    {severityCounts.high}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-2">Tests Réussis</p>
                  <p className="text-4xl font-bold text-green-500" data-testid="text-passed-count">
                    {passedFindings.length}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Severity Breakdown */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Répartition par Sévérité</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        Critique
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {severityCounts.critical} {severityCounts.critical === 1 ? 'problème' : 'problèmes'}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-red-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(severityCounts.critical / Math.max(findings.length, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        Élevé
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {severityCounts.high} {severityCounts.high === 1 ? 'problème' : 'problèmes'}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-yellow-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(severityCounts.high / Math.max(findings.length, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-primary" />
                        Moyen
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {severityCounts.medium} {severityCounts.medium === 1 ? 'problème' : 'problèmes'}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-primary h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(severityCounts.medium / Math.max(findings.length, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        Réussi
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {passedFindings.length} {passedFindings.length === 1 ? 'test' : 'tests'}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-green-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(passedFindings.length / Math.max(findings.length, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Findings */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Résultats Détaillés</CardTitle>
              </CardHeader>
              <CardContent>
                {findingsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-32 bg-muted rounded-lg"></div>
                      </div>
                    ))}
                  </div>
                ) : failedFindings.length === 0 ? (
                  <div className="text-center py-12">
                    <ShieldCheck className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2 text-green-500">Tous les Tests Réussis !</h3>
                    <p className="text-muted-foreground">
                      Aucune vulnérabilité de sécurité n'a été trouvée sur votre site web.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {failedFindings.map((finding: VulnerabilityFinding) => (
                      <VulnerabilityCard key={finding.id} finding={finding} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Checklist */}
            {failedFindings.length > 0 && (
              <Card className="mb-8">
                <CardHeader>
                  <CardTitle>Liste d'Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {checklist.map((item) => (
                      <div key={item.id} className="flex items-start p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                        <Checkbox 
                          className="mt-1 mr-3"
                          data-testid={`checkbox-${item.id}`}
                        />
                        <div className="flex-1">
                          <p className="font-medium">{item.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Priorité: {item.priority} • Temps estimé: {item.estimatedTime}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-6 border-t border-border">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">
                          Temps total estimé: <span className="font-semibold text-foreground">10 heures</span>
                        </p>
                        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded">
                          <div className="flex items-center gap-2 mb-2">
                            <Info className="h-4 w-4" />
                            <p className="font-medium">Comprendre le score de sécurité:</p>
                          </div>
                          <div className="space-y-2">
                            {scoreExplanation.ranges.map((range) => (
                              <div key={range.label} className="flex items-start space-x-2">
                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${range.bgColor} ${range.color} mt-0.5`}>
                                  {range.min}-{range.max}
                                </span>
                                <div>
                                  <span className="font-medium">{range.label}</span>
                                  <p className="text-xs mt-0.5">{range.description}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      <Button size="sm" data-testid="button-mark-resolved">
                        Marquer comme Résolu
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/scan/new">
                <a className="flex-1">
                  <Button className="w-full glow-orange" data-testid="button-new-scan">
                    <Plus className="h-4 w-4 mr-2" />
                    Lancer une Nouvelle Analyse
                  </Button>
                </a>
              </Link>
              <Link href="/dashboard">
                <a className="flex-1">
                  <Button variant="outline" className="w-full" data-testid="button-back-dashboard">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Retour au Tableau de Bord
                  </Button>
                </a>
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
