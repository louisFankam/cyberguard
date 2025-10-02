import { useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ScanForm from "@/components/scan/scan-form";
import { useIsMobile } from "@/hooks/use-mobile";
import { InsertScan } from "@shared/schema";
import { Info, Clock } from "lucide-react";

export default function NewScanPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const { data: owaspVulnerabilities = [] } = useQuery<typeof import("@shared/schema").owaspVulnerabilities>({
    queryKey: ["/api/owasp"],
  });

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
        title: "Scan Started",
        description: `Security scan for ${scan.url} has been initiated.`,
      });
      setLocation(`/scan/${scan.id}/progress`);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start scan",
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
              <h1 className="text-3xl font-bold mb-2">New Security Scan</h1>
              <p className="text-muted-foreground">Configure and launch a comprehensive OWASP security scan</p>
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
                        <h4 className="font-semibold mb-2">What is OWASP Top 10?</h4>
                        <p className="text-sm text-muted-foreground">
                          The OWASP Top 10 is a standard awareness document representing a broad consensus about the most critical security risks to web applications.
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
                        <h4 className="font-semibold mb-2">Scan Duration</h4>
                        <p className="text-sm text-muted-foreground">
                          Typical scans complete in 2-15 minutes depending on your site's complexity and the chosen scan depth.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Start Guide */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Start Guide</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 pt-0">
                    <div className="space-y-4 text-sm">
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</div>
                        <div>
                          <p className="font-medium">Enter your website URL</p>
                          <p className="text-muted-foreground text-xs">Include the full URL with https://</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</div>
                        <div>
                          <p className="font-medium">Choose scan depth</p>
                          <p className="text-muted-foreground text-xs">Standard is recommended for most sites</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</div>
                        <div>
                          <p className="font-medium">Select vulnerabilities</p>
                          <p className="text-muted-foreground text-xs">All OWASP Top 10 selected by default</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">4</div>
                        <div>
                          <p className="font-medium">Start the scan</p>
                          <p className="text-muted-foreground text-xs">Monitor progress in real-time</p>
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
    </div>
  );
}
