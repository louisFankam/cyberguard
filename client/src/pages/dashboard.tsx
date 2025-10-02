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
  BarChart3 
} from "lucide-react";

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
            Completed
          </Badge>
        );
      case "running":
        return (
          <Badge variant="secondary" className="bg-blue-500/10 text-blue-500">
            <Activity className="h-3 w-3 mr-1 animate-pulse" />
            Running
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  const getScoreBadge = (score: number | null) => {
    if (!score) return null;
    
    if (score >= 90) {
      return <span className="text-green-500 font-bold text-lg">{score}/100</span>;
    } else if (score >= 70) {
      return <span className="text-yellow-500 font-bold text-lg">{score}/100</span>;
    } else {
      return <span className="text-red-500 font-bold text-lg">{score}/100</span>;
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
        
        <main className="flex-1 overflow-y-auto bg-background p-6 lg:p-8">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-muted-foreground">Monitor and manage your security scans</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Globe className="h-6 w-6 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">Total</span>
                </div>
                <div className="text-3xl font-bold mb-1">{stats.totalScans}</div>
                <p className="text-sm text-muted-foreground">Total Scans</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-500" />
                  </div>
                  <span className="text-xs text-muted-foreground">Completed</span>
                </div>
                <div className="text-3xl font-bold mb-1">{stats.completed}</div>
                <p className="text-sm text-muted-foreground">Secure Sites</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-yellow-500" />
                  </div>
                  <span className="text-xs text-muted-foreground">Running</span>
                </div>
                <div className="text-3xl font-bold mb-1">{stats.running}</div>
                <p className="text-sm text-muted-foreground">In Progress</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                    <XCircle className="h-6 w-6 text-red-500" />
                  </div>
                  <span className="text-xs text-muted-foreground">Issues</span>
                </div>
                <div className="text-3xl font-bold mb-1">{stats.issues}</div>
                <p className="text-sm text-muted-foreground">Need Attention</p>
              </CardContent>
            </Card>
          </div>

          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex-1 w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search scans..." 
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            <Link href="/scan/new">
              <a>
                <Button className="glow-orange w-full sm:w-auto" data-testid="button-new-scan">
                  <Plus className="h-4 w-4 mr-2" />
                  New Scan
                </Button>
              </a>
            </Link>
          </div>

          {/* Recent Scans */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Recent Scans
                <Link href="/scan/new">
                  <a>
                    <Button size="sm" className="glow-orange">
                      New Scan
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
                  <h3 className="text-lg font-semibold mb-2">No scans yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start securing your website by running your first scan
                  </p>
                  <Link href="/scan/new">
                    <a>
                      <Button className="glow-orange">
                        <Plus className="h-4 w-4 mr-2" />
                        Start First Scan
                      </Button>
                    </a>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="lg:hidden space-y-4">
                    {scans.map((scan: Scan) => (
                      <div key={scan.id} className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="font-medium mb-1">{scan.url}</div>
                            <div className="text-sm text-muted-foreground">
                              {scan.createdAt && new Date(scan.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          {getStatusBadge(scan)}
                        </div>
                        <div className="flex items-center justify-between">
                          {scan.status === "running" ? (
                            <div className="flex-1 mr-4">
                              <div className="w-full bg-muted rounded-full h-2">
                                <div 
                                  className="bg-primary h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${scan.progress || 0}%` }}
                                />
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                {scan.progress || 0}% complete
                              </p>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-2">
                              {getScoreBadge(scan.score)}
                            </div>
                          )}
                          <div className="flex space-x-2">
                            {scan.status === "running" && (
                              <Link href={`/scan/${scan.id}/progress`}>
                                <a>
                                  <Button size="sm" variant="outline" data-testid={`button-progress-${scan.id}`}>
                                    View
                                  </Button>
                                </a>
                              </Link>
                            )}
                            {scan.status === "completed" && (
                              <Link href={`/scan/${scan.id}/report`}>
                                <a>
                                  <Button size="sm" variant="outline" data-testid={`button-report-${scan.id}`}>
                                    <FileText className="h-3 w-3 mr-1" />
                                    Report
                                  </Button>
                                </a>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Website</th>
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Date</th>
                          <th className="text-left px-6 py-3 text-sm font-semibold text-muted-foreground">Status</th>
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
                                  <div className="text-sm text-muted-foreground">{scan.name || "Unnamed scan"}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-muted-foreground">
                              {scan.createdAt && new Date(scan.createdAt).toLocaleDateString()}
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
                                getScoreBadge(scan.score)
                              )}
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              {scan.status === "running" && (
                                <Link href={`/scan/${scan.id}/progress`}>
                                  <a>
                                    <Button size="sm" variant="outline" data-testid={`button-progress-${scan.id}`}>
                                      View Progress
                                    </Button>
                                  </a>
                                </Link>
                              )}
                              {scan.status === "completed" && (
                                <Link href={`/scan/${scan.id}/report`}>
                                  <a>
                                    <Button size="sm" variant="outline" data-testid={`button-report-${scan.id}`}>
                                      <FileText className="h-3 w-3 mr-1" />
                                      View Report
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
