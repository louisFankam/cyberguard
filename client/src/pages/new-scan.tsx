import * as React from "react";
import { useState, useEffect } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-notification";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ScanForm from "@/components/scan/scan-form";
import ScanProgressModal from "@/components/scan/scan-progress-modal";
import { useIsMobile } from "@/hooks/use-mobile";
import { InsertScan, Scan } from "@shared/schema";
import { Info, Clock } from "lucide-react";

export default function NewScanPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [createdScanId, setCreatedScanId] = useState("");
  const [currentStep, setCurrentStep] = useState("Initialisation du scan...");

  const { data: owaspVulnerabilities = [] } = useQuery<typeof import("@shared/schema").owaspVulnerabilities>({
    queryKey: ["/api/owasp"],
  });

  // Query pour suivre les données du scan en temps réel
  const { data: scanData, isLoading: scanDataLoading } = useQuery<Scan>({
    queryKey: ["/api/scans", createdScanId],
    enabled: !!createdScanId && showProgressModal,
    refetchInterval: (query) => {
      // Rafraîchir toutes les 2 secondes si le scan est en cours ou pending
      const data = query.state.data;
      return (data?.status === "running" || data?.status === "pending") ? 2000 : false;
    },
  });

  // Mettre à jour l'état actuel du scan basé sur les données reçues
  useEffect(() => {
    if (scanData) {
      if (scanData.status === "running" && scanData.progress) {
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

        const stepIndex = Math.min(Math.floor((scanData.progress / 100) * owaspSteps.length), owaspSteps.length - 1);
        setCurrentStep(owaspSteps[stepIndex]);
      }

      // Auto-redirection vers la page de progression UNIQUEMENT si le scan vient de démarrer
      // Évite les redirections intempestives quand le scan est déjà en cours
      if (scanData.status === "running" && window.location.pathname === "/new-scan" && scanData.progress <= 5) {
        setTimeout(() => {
          setLocation(`/scan/${createdScanId}/progress`);
          setShowProgressModal(false);
        }, 1000); // Délai d'1 seconde pour laisser le temps à l'animation de démarrer
      }

      // Forcer la fermeture de la modal si le scan est terminé ou échoué
      if ((scanData.status === "completed" || scanData.status === "failed") && showProgressModal) {
        setTimeout(() => {
          setShowProgressModal(false);
          if (scanData.status === "completed") {
            setLocation(`/scan/${createdScanId}/report`);
          }
        }, 2000); // Laisser 2 secondes pour voir l'animation de fin
      }
    }
  }, [scanData, createdScanId, setLocation]);

  const createScanMutation = useMutation({
    mutationFn: async (scanData: InsertScan) => {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(scanData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create scan");
      }

      return response.json();
    },
    onSuccess: (scan) => {
      toast({
        title: "Analyse Démarrée",
        description: `L'analyse de sécurité pour ${scan.url} a été initiée.`,
      });
      setCreatedScanId(scan.id);
      setShowProgressModal(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Échec du démarrage de l'analyse",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation pour annuler un scan
  const cancelScanMutation = useMutation({
    mutationFn: async (scanId: string) => {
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
      toast({
        title: "Scan Annulé",
        description: "L'analyse de sécurité a été annulée avec succès.",
      });
      setShowProgressModal(false);
      setCreatedScanId("");
    },
    onError: (error: Error) => {
      toast({
        title: "Échec de l'annulation",
        description: error.message,
        variant: "destructive",
      });
    }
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

  const handleSubmit = async (data: InsertScan) => {
    await createScanMutation.mutateAsync(data);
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
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">Nouvelle Analyse de Sécurité</h1>
              <p className="text-muted-foreground">Configurez et lancez une analyse de sécurité OWASP complète</p>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ScanForm 
                  onSubmit={handleSubmit}
                  isLoading={createScanMutation.isPending}
                  owaspVulnerabilities={[...owaspVulnerabilities]}
                />
              </div>

              <div className="space-y-6">
                {/* Info Cards */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-3">
                      <Info className="h-5 w-5 text-primary mt-1" />
                      <div>
                        <h4 className="font-semibold mb-2">Qu'est-ce que l'OWASP Top 10 ?</h4>
                        <p className="text-sm text-muted-foreground">
                          L'OWASP Top 10 est un document de sensibilisation standard représentant un consensus large sur les risques de sécurité les plus critiques pour les applications web.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-3">
                      <Clock className="h-5 w-5 text-primary mt-1" />
                      <div>
                        <h4 className="font-semibold mb-2">Durée d'Analyse</h4>
                        <p className="text-sm text-muted-foreground">
                          Les analyses typiques se terminent en 2-15 minutes selon la complexité de votre site et la profondeur d'analyse choisie.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Start Guide */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Guide de Démarrage Rapide</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 pt-0">
                    <div className="space-y-4 text-sm">
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</div>
                        <div>
                          <p className="font-medium">Entrez l'URL de votre site web</p>
                          <p className="text-muted-foreground text-xs">Incluez l'URL complète avec https://</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</div>
                        <div>
                          <p className="font-medium">Choisissez la profondeur d'analyse</p>
                          <p className="text-muted-foreground text-xs">Standard est recommandé pour la plupart des sites</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</div>
                        <div>
                          <p className="font-medium">Sélectionnez les vulnérabilités</p>
                          <p className="text-muted-foreground text-xs">Tout OWASP Top 10 sélectionné par défaut</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">4</div>
                        <div>
                          <p className="font-medium">Lancez l'analyse</p>
                          <p className="text-muted-foreground text-xs">Surveillez la progression en temps réel</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Scan Progress Modal */}
      <ScanProgressModal
        isOpen={showProgressModal}
        scanId={createdScanId}
        currentStep={currentStep}
        progress={scanData?.progress || 0}
        status={scanData?.status || "pending"}
        onComplete={() => {
          setShowProgressModal(false);
          if (scanData?.status === "completed") {
            setLocation(`/scan/${createdScanId}/report`);
          }
        }}
        onNavigateToProgress={() => {
          setShowProgressModal(false);
          setLocation(`/scan/${createdScanId}/progress`);
        }}
        onCancel={() => {
          if (window.confirm("Êtes-vous sûr de vouloir annuler ce scan ? Cette action ne peut pas être annulée.")) {
            cancelScanMutation.mutate(createdScanId);
          }
        }}
      />
    </div>
  );
}
