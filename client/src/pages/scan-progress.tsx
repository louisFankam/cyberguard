import { useState, useEffect } from "react";
import { Link, Redirect, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ProgressRoadmap from "@/components/scan/progress-roadmap";
import { useIsMobile } from "@/hooks/use-mobile";
import { Scan, VulnerabilityFinding } from "@shared/schema";
import { ArrowLeft, Pause, X, Clock, BarChart3 } from "lucide-react";

export default function ScanProgressPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [match, params] = useRoute("/scan/:id/progress");
  const isMobile = useIsMobile();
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
    refetchInterval: (data) => {
      // Only refetch if scan is still running
      return scan?.status === "running" ? 3000 : false;
    },
  });

  // Auto-redirect to report when scan is completed
  useEffect(() => {
    if (scan?.status === "completed") {
      const timer = setTimeout(() => {
        window.location.href = `/scan/${scanId}/report`;
      }, 2000);
      return () => clearTimeout(timer);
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
    if (scan.status === "completed") return "Completed";
    if (scan.status === "failed") return "Failed";
    
    const progress = scan.progress || 0;
    if (progress === 0) return "Starting...";
    
    // Rough estimation based on progress
    const remainingSteps = 10 - Math.floor(progress / 10);
    const estimatedMinutes = remainingSteps * 0.5; // ~30 seconds per step
    
    if (estimatedMinutes < 1) return "Less than 1 minute";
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
                    Dashboard
                  </a>
                </Link>
                <span className="mx-2">→</span>
                <span>Scan Progress</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Security Scan in Progress</h1>
                  <p className="text-muted-foreground font-mono text-sm" data-testid="text-scan-url">
                    {scan.url}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground mb-1">Progress</div>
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
                    <div className="text-sm text-muted-foreground mb-1">Overall Progress</div>
                    <div className="text-3xl font-bold">{scan.progress || 0}%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground mb-1">Estimated Time Remaining</div>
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
                        <span>Scanning in progress...</span>
                      </>
                    )}
                    {scan.status === "completed" && (
                      <>
                        <div className="w-2 h-2 bg-green-500 rounded-full" />
                        <span>Scan completed successfully</span>
                      </>
                    )}
                    {scan.status === "failed" && (
                      <>
                        <div className="w-2 h-2 bg-red-500 rounded-full" />
                        <span>Scan failed</span>
                      </>
                    )}
                  </div>
                  <div className="text-muted-foreground">
                    Started at {scan.createdAt && new Date(scan.createdAt).toLocaleTimeString()}
                  </div>
                </div>

                {scan.status === "completed" && (
                  <div className="mt-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <div className="flex items-center space-x-2 text-green-500 text-sm">
                      <BarChart3 className="h-4 w-4" />
                      <span>Scan completed! Redirecting to report in a moment...</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* OWASP Roadmap */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>OWASP Top 10 Vulnerability Scan</span>
                  {scan.status === "running" && (
                    <Badge variant="secondary" className="bg-primary/10 text-primary">
                      <div className="w-2 h-2 bg-primary rounded-full animate-pulse mr-2" />
                      Live
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <ProgressRoadmap 
                  findings={findings}
                  scanStatus={scan.status}
                  progress={scan.progress || 0}
                />
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              {scan.status === "running" && (
                <Button 
                  variant="destructive"
                  className="flex-1"
                  data-testid="button-cancel-scan"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel Scan
                </Button>
              )}
              
              {scan.status === "completed" && (
                <Link href={`/scan/${scanId}/report`}>
                  <a className="flex-1">
                    <Button className="w-full glow-orange" data-testid="button-view-report">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      View Full Report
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
                    Back to Dashboard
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
