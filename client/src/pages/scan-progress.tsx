import * as React from "react";
import { useState, useEffect } from "react";
import { Link, Redirect, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ScanProgressModal from "@/components/scan/scan-progress-modal";
import { useIsMobile } from "@/hooks/use-mobile";
import { Scan, VulnerabilityFinding } from "@shared/schema";
import { ArrowLeft, Pause, X, Clock, BarChart3 } from "lucide-react";

export default function ScanProgressPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [match, params] = useRoute("/scan/:id/progress");
  const isMobile = useIsMobile();
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [currentScanStep, setCurrentScanStep] = useState("");
  const scanId = params?.id;

  const { data: scan, isLoading: scanLoading, refetch } = useQuery<Scan>({
    queryKey: ["/api/scans", scanId],
    enabled: !!scanId && !!user,
    refetchInterval: (query) => {
      // Only refetch if scan is still running
      return query.state.data?.status === "running" ? 2000 : false;
    },
  });

  const { data: findings = [], refetch: refetchFindings } = useQuery<VulnerabilityFinding[]>({
    queryKey: ["/api/scans", scanId, "findings"],
    enabled: !!scanId && !!user,
    refetchInterval: (query) => {
      // Only refetch if scan is still running
      return query.state.data?.status === "running" ? 3000 : false;
    },
  });

  const cancelScanMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/scans/${scanId}/cancel`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Échec de l'annulation du scan");
      }

      return response.json();
    },
    onSuccess: () => {
      // Close modal and redirect to dashboard
      setShowProgressModal(false);
      window.location.href = "/dashboard";
    },
    onError: (error: Error) => {
      console.error("Failed to cancel scan:", error);
      // Could add a toast notification here
    }
  });

  const handleCancelScan = () => {
    if (window.confirm("Êtes-vous sûr de vouloir annuler ce scan ? Cette action ne peut pas être annulée.")) {
      cancelScanMutation.mutate();
    }
  };

  // Calculate current step based on progress
  useEffect(() => {
    if (scan?.status === "running" && scan.progress) {
      const owaspSteps = [
        "A01 - Broken Access Control",
        "A02 - Cryptographic Failures", 
        "A03 - Injection",
        "A04 - Insecure Design",
        "A05 - Security Misconfiguration",
        "A06 - Vulnerable Components",
        "A07 - Authentication Failures",
        "A08 - Software Integrity Failures",
        "A09 - Security Logging Failures", 
        "A10 - Server-Side Request Forgery"
      ];
      
      const stepIndex = Math.min(Math.floor((scan.progress / 100) * owaspSteps.length), owaspSteps.length - 1);
      setCurrentScanStep(owaspSteps[stepIndex]);
    }
  }, [scan?.progress, scan?.status]);

  // Show modal when scan is running and close when completed
  useEffect(() => {
    if (scan?.status === "running") {
      setShowProgressModal(true);
    } else if (scan?.status === "completed" || scan?.status === "failed") {
      // Close modal when scan is finished
      setShowProgressModal(false);
    }
  }, [scan?.status, scanId]);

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

  if (!match || !scan) {
    return <Redirect to="/dashboard" />;
  }

  const getEstimatedTime = () => {
    if (scan.status === "completed") return "Terminé";
    if (scan.status === "failed") return "Échoué";

    const progress = scan.progress || 0;
    if (progress === 0) return "Démarrage...";

    // Rough estimation based on progress
    const remainingSteps = 10 - Math.floor(progress / 10);
    const estimatedMinutes = remainingSteps * 0.5; // ~30 seconds per step

    if (estimatedMinutes < 1) return "Moins d'une minute";
    return `~${Math.ceil(estimatedMinutes)} minutes`;
  };

  const getStatusColor = () => {
    switch (scan.status) {
      case "completed": return "text-green-500";
      case "failed": return "text-red-500";
      case "running": return "text-primary";
      default: return "text-muted-foreground";
    }
  };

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
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center text-sm text-muted-foreground mb-2">
                <Link href="/dashboard">
                  <a className="hover:text-foreground transition-colors" data-testid="link-dashboard">
                    Tableau de Bord
                  </a>
                </Link>
                <span className="mx-2">→</span>
                <span>Progression du Scan</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Analyse de Sécurité en Cours</h1>
                  <p className="text-muted-foreground font-mono text-sm" data-testid="text-scan-url">
                    {scan.url}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground mb-1">Progression</div>
                  <div className={`text-3xl font-bold ${getStatusColor()}`} data-testid="text-progress">
                    {scan.progress || 0}%
                  </div>
                </div>
              </div>
            </div>

            {/* Overall Progress Card */}
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Progression Globale</div>
                    <div className="text-3xl font-bold">{scan.progress || 0}%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground mb-1">Temps Estimé Restant</div>
                    <div className="text-lg font-semibold text-primary" data-testid="text-estimated-time">
                      {getEstimatedTime()}
                    </div>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden mb-4">
                  <div 
                    className="bg-gradient-to-r from-primary to-primary/80 h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${scan.progress || 0}%` }}
                    data-testid="progress-bar"
                  />
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    {scan.status === "running" && (
                      <>
                        <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                        <span>Scan en cours...</span>
                      </>
                    )}
                    {scan.status === "completed" && (
                      <>
                        <div className="w-2 h-2 bg-green-500 rounded-full" />
                        <span>Scan terminé avec succès</span>
                      </>
                    )}
                    {scan.status === "failed" && (
                      <>
                        <div className="w-2 h-2 bg-red-500 rounded-full" />
                        <span>Scan échoué</span>
                      </>
                    )}
                  </div>
                  <div className="text-muted-foreground">
                    Démarré à {scan.created_at && new Date(scan.created_at).toLocaleTimeString()}
                  </div>
                </div>

                {scan.status === "completed" && (
                  <div className="mt-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <div className="flex items-center space-x-2 text-green-500 text-sm">
                      <BarChart3 className="h-4 w-4" />
                      <span>Scan terminé ! Vous pouvez maintenant consulter le rapport complet.</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* OWASP Roadmap */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>Scan des Vulnérabilités OWASP Top 10</span>
                  {scan.status === "running" && (
                    <Badge variant="secondary" className="bg-primary/10 text-primary">
                      <div className="w-2 h-2 bg-primary rounded-full animate-pulse mr-2" />
                      Live
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {findings.length > 0 ? (
                    <div className="space-y-2">
                      <h4 className="font-medium">Vulnérabilités détectées ({findings.length})</h4>
                      {findings.map((finding) => (
                        <div key={finding.id} className="p-3 bg-muted/30 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{finding.title}</span>
                            <Badge variant={finding.severity === 'critical' ? 'destructive' :
                                           finding.severity === 'high' ? 'destructive' :
                                           finding.severity === 'medium' ? 'secondary' : 'outline'}>
                              {finding.severity}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Aucune vulnérabilité détectée pour le moment</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              {scan.status === "running" && (
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleCancelScan}
                  disabled={cancelScanMutation.isPending}
                  data-testid="button-cancel-scan"
                >
                  <X className="h-4 w-4 mr-2" />
                  {cancelScanMutation.isPending ? "Annulation..." : "Cancel Scan"}
                </Button>
              )}
              
              {scan.status === "completed" && (
                <Link href={`/scan/${scanId}/report`}>
                  <a className="flex-1">
                    <Button className="w-full glow-orange" data-testid="button-view-report">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Voir le Rapport Complet
                    </Button>
                  </a>
                </Link>
              )}
              
              <Link href="/dashboard">
                <a className="flex-1">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    data-testid="button-back-dashboard"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Retour au Tableau de Bord
                  </Button>
                </a>
              </Link>
            </div>
          </div>
        </main>
      </div>

      {/* Scan Progress Modal */}
      <ScanProgressModal
        isOpen={showProgressModal}
        scanId={scanId}
        currentStep={currentScanStep}
        progress={scan?.progress || 0}
        status={scan?.status}
        onComplete={() => {
          setShowProgressModal(false);
          window.location.href = `/scan/${scanId}/report`;
        }}
        onNavigateToProgress={() => {
          setShowProgressModal(false);
          // Reste sur la page de progression déjà
        }}
        onCancel={handleCancelScan}
      />
    </div>
  );
}
