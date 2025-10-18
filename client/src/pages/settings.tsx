import * as React from "react";
import { useState, useEffect } from "react";
import { Link, Redirect } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-notification";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import {
  Save,
  Settings,
  Download,
  Trash2,
  ChevronRight
} from "lucide-react";

export default function SettingsPage() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Fetch user settings
  const { data: userSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/user/settings"],
    queryFn: async () => {
      const response = await fetch("/api/user/settings", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch settings");
      }
      return response.json();
    },
  });

  // Form states
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    scanCompleted: true,
    scanFailed: true,
    securityAlerts: true,
    weeklyReports: false
  });

  const [securitySettings, setSecuritySettings] = useState({
    sessionTimeout: "30",
    apiAccessEnabled: false
  });

  const [scanSettings, setScanSettings] = useState({
    defaultDepth: "standard",
    autoRetries: 3,
    scanTimeout: "15",
    concurrentScans: 2
  });

  const [appearanceSettings, setAppearanceSettings] = useState({
    theme: "dark",
    language: "fr",
    dateFormat: "DD/MM/YYYY",
    compactMode: false
  });

  // Initialize form with fetched data
  useEffect(() => {
    if (userSettings) {
      setNotificationSettings({
        emailNotifications: userSettings.emailNotifications,
        scanCompleted: userSettings.scanCompleted,
        scanFailed: userSettings.scanFailed,
        securityAlerts: userSettings.securityAlerts,
        weeklyReports: userSettings.weeklyReports
      });

      setSecuritySettings({
        sessionTimeout: userSettings.sessionTimeout,
        apiAccessEnabled: userSettings.apiAccessEnabled
      });

      setScanSettings({
        defaultDepth: userSettings.defaultScanDepth,
        autoRetries: userSettings.autoRetries,
        scanTimeout: userSettings.scanTimeout,
        concurrentScans: userSettings.concurrentScans
      });

      setAppearanceSettings({
        theme: userSettings.theme,
        language: userSettings.language,
        dateFormat: userSettings.dateFormat,
        compactMode: userSettings.compactMode
      });
    }
  }, [userSettings]);

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: any) => {
      const response = await fetch("/api/user/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update settings");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Paramètres sauvegardés",
        description: "Vos paramètres ont été enregistrés avec succès.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/user", {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete account");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Compte supprimé",
        description: "Votre compte a été supprimé avec succès.",
        variant: "destructive",
      });
      setTimeout(() => logout(), 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSaveAllSettings = async () => {
    const allSettings = {
      ...notificationSettings,
      ...securitySettings,
      ...scanSettings,
      ...appearanceSettings
    };

    updateSettingsMutation.mutate(allSettings);
  };

  const handleExportData = () => {
    const userData = {
      user: {
        name: user.name,
        email: user.email,
        company: user.company
      },
      settings: {
        notifications: notificationSettings,
        security: securitySettings,
        scan: scanSettings,
        appearance: appearanceSettings
      },
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(userData, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cyberguard-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Données exportées",
      description: "Vos données ont été téléchargées avec succès.",
    });
  };

  const handleDeleteAccount = () => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible et toutes vos données seront perdues.")) {
      deleteAccountMutation.mutate();
    }
  };

  if (settingsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">Paramètres</h1>
              <p className="text-muted-foreground">
                Gérez vos préférences et paramètres
              </p>
            </div>

            {/* Notifications Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(notificationSettings).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium capitalize">
                        {key === "emailNotifications" && "Notifications par email"}
                        {key === "scanCompleted" && "Scan terminé"}
                        {key === "scanFailed" && "Scan échoué"}
                        {key === "securityAlerts" && "Alertes de sécurité"}
                        {key === "weeklyReports" && "Rapports hebdomadaires"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {key === "emailNotifications" && "Recevoir les notifications par email"}
                        {key === "scanCompleted" && "Être notifié quand un scan se termine"}
                        {key === "scanFailed" && "Être alerté quand un scan échoue"}
                        {key === "securityAlerts" && "Recevoir les alertes de sécurité critiques"}
                        {key === "weeklyReports" && "Rapport récapitulatif hebdomadaire"}
                      </p>
                    </div>
                    <button
                      onClick={() => setNotificationSettings({...notificationSettings, [key]: !value})}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        value ? 'bg-primary' : 'bg-muted'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${
                          value ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Security Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Sécurité
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Délai d'expiration de session</p>
                    <p className="text-sm text-muted-foreground">Déconnexion automatique après inactivité</p>
                  </div>
                  <select
                    value={securitySettings.sessionTimeout}
                    onChange={(e) => setSecuritySettings({...securitySettings, sessionTimeout: e.target.value})}
                    className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">1 heure</option>
                    <option value="240">4 heures</option>
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Accès API</p>
                    <p className="text-sm text-muted-foreground">Autoriser l'accès via API</p>
                  </div>
                  <button
                    onClick={() => setSecuritySettings({...securitySettings, apiAccessEnabled: !securitySettings.apiAccessEnabled})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      securitySettings.apiAccessEnabled ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${
                        securitySettings.apiAccessEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Scan Settings Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Paramètres de Scan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Profondeur par défaut</label>
                  <select
                    value={scanSettings.defaultDepth}
                    onChange={(e) => setScanSettings({...scanSettings, defaultDepth: e.target.value})}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                  >
                    <option value="quick">Rapide (2-5 min)</option>
                    <option value="standard">Standard (5-10 min)</option>
                    <option value="deep">Approfondie (10-20 min)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Tentatives de retry</label>
                    <Input
                      type="number"
                      value={scanSettings.autoRetries}
                      onChange={(e) => setScanSettings({...scanSettings, autoRetries: parseInt(e.target.value)})}
                      min="1"
                      max="5"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Timeout (minutes)</label>
                    <Input
                      type="number"
                      value={scanSettings.scanTimeout}
                      onChange={(e) => setScanSettings({...scanSettings, scanTimeout: e.target.value})}
                      min="5"
                      max="60"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Scans simultanés maximum</label>
                  <Input
                    type="number"
                    value={scanSettings.concurrentScans}
                    onChange={(e) => setScanSettings({...scanSettings, concurrentScans: parseInt(e.target.value)})}
                    min="1"
                    max="5"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Appearance Settings Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Apparence
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Thème</label>
                    <select
                      value={appearanceSettings.theme}
                      onChange={(e) => setAppearanceSettings({...appearanceSettings, theme: e.target.value})}
                      className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    >
                      <option value="dark">Sombre</option>
                      <option value="light">Clair</option>
                      <option value="system">Système</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Langue</label>
                    <select
                      value={appearanceSettings.language}
                      onChange={(e) => setAppearanceSettings({...appearanceSettings, language: e.target.value})}
                      className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    >
                      <option value="fr">Français</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Format de date</label>
                  <select
                    value={appearanceSettings.dateFormat}
                    onChange={(e) => setAppearanceSettings({...appearanceSettings, dateFormat: e.target.value})}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                  >
                    <option value="DD/MM/YYYY">JJ/MM/AAAA</option>
                    <option value="MM/DD/YYYY">MM/JJ/AAAA</option>
                    <option value="YYYY-MM-DD">AAAA-MM-JJ</option>
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Mode compact</p>
                    <p className="text-sm text-muted-foreground">Interface plus condensée</p>
                  </div>
                  <button
                    onClick={() => setAppearanceSettings({...appearanceSettings, compactMode: !appearanceSettings.compactMode})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      appearanceSettings.compactMode ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${
                        appearanceSettings.compactMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-4 mb-6">
              <Button
                onClick={handleSaveAllSettings}
                disabled={updateSettingsMutation.isPending}
                className="flex-1"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateSettingsMutation.isPending ? "Sauvegarde..." : "Sauvegarder tous les paramètres"}
              </Button>
            </div>

            {/* Data Management Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Gestion des Données
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                  <div>
                    <p className="font-medium">Exporter mes données</p>
                    <p className="text-sm text-muted-foreground">Téléchargez toutes vos données au format JSON</p>
                  </div>
                  <Button variant="outline" onClick={handleExportData}>
                    <Download className="h-4 w-4 mr-2" />
                    Exporter
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border border-red-200 bg-red-50/50 rounded-lg">
                  <div>
                    <p className="font-medium text-red-700">Supprimer mon compte</p>
                    <p className="text-sm text-red-600">Cette action est irréversible</p>
                  </div>
                  <Button variant="destructive" onClick={handleDeleteAccount} disabled={deleteAccountMutation.isPending}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    {deleteAccountMutation.isPending ? "Suppression..." : "Supprimer"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Help Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Aide
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Link href="/dashboard">
                  <Button variant="outline" className="w-full justify-between">
                    <span>Retour au tableau de bord</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}