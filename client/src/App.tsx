import * as React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { NotificationDisplay } from "@/components/ui/notification-display";
// import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import AdminLoginPage from "@/pages/admin-login";
import SignupPage from "@/pages/signup";
import DashboardPage from "@/pages/dashboard";
import MyScansPage from "@/pages/my-scans";
import ReportsPage from "@/pages/reports";
import SettingsPage from "@/pages/settings";
import NewScanPage from "@/pages/new-scan";
import PricingPage from "@/pages/pricing";
import ScanProgressPage from "@/pages/scan-progress";
import ScanReportPage from "@/pages/scan-report";
import AdminPage from "@/pages/admin";
import AdminApiKeysPage from "@/pages/admin-api-keys";
import AdminUsersPage from "@/pages/admin-users";
import AdminLogsPage from "@/pages/admin-logs";
import AdminPlansPage from "@/pages/admin-plans";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/admin-login" component={AdminLoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/admin/api-keys" component={AdminApiKeysPage} />
      <Route path="/admin/users" component={AdminUsersPage} />
      <Route path="/admin/logs" component={AdminLogsPage} />
      <Route path="/admin/plans" component={AdminPlansPage} />
      <Route path="/my-scans" component={MyScansPage} />
      <Route path="/reports" component={ReportsPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/scan/new" component={NewScanPage} />
      <Route path="/scan/:id/progress" component={ScanProgressPage} />
      <Route path="/scan/:id/report" component={ScanReportPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="dark min-h-screen bg-background text-foreground">
          <NotificationDisplay />
          <Router />
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
