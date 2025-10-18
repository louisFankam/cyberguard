import * as React from "react";
import { useState, useEffect } from "react";
import { Redirect } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useResponsive } from "@/hooks/use-responsive";
import {
  DollarSign,
  CreditCard,
  Users,
  Star,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  TrendingUp,
  RefreshCw
} from "lucide-react";
import { DEFAULT_PLANS, SubscriptionPlan } from "@shared/schema";

export default function AdminPlansPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 0,
    currency: "USD",
    billingCycle: "monthly",
    features: [] as string[],
    maxScans: 5,
    maxApiCalls: 100,
    maxFileSize: 10,
    supportLevel: "basic",
    sortOrder: 1,
    isActive: true
  });

  const [newFeature, setNewFeature] = useState("");

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      window.location.href = '/dashboard';
      return;
    }
    loadPlans();
  }, [isAdmin]);

  const loadPlans = async () => {
    setLoading(true);
    try {
      // Simuler le chargement des plans depuis l'API
      // En réalité, vous feriez: const response = await fetch('/api/admin/plans')
      // Pour l'instant, utilisons les plans par défaut
      setPlans(DEFAULT_PLANS as SubscriptionPlan[]);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: 0,
      currency: "USD",
      billingCycle: "monthly",
      features: [],
      maxScans: 5,
      maxApiCalls: 100,
      maxFileSize: 10,
      supportLevel: "basic",
      sortOrder: 1,
      isActive: true
    });
    setNewFeature("");
    setEditingPlan(null);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // En réalité, vous feriez un appel API pour sauvegarder
    console.log('Saving plan:', formData);
    resetForm();
    loadPlans();
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature.trim()]
      }));
      setNewFeature("");
    }
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const editPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      features: plan.features,
      maxScans: plan.maxScans,
      maxApiCalls: plan.maxApiCalls,
      maxFileSize: plan.maxFileSize,
      supportLevel: plan.supportLevel,
      sortOrder: plan.sortOrder,
      isActive: plan.isActive
    });
    setShowForm(true);
  };

  const togglePlanStatus = async (planId: string) => {
    // En réalité, vous feriez un appel API
    console.log('Toggling plan status:', planId);
    loadPlans();
  };

  const deletePlan = async (planId: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce plan ?')) {
      // En réalité, vous feriez un appel API
      console.log('Deleting plan:', planId);
      loadPlans();
    }
  };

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

  if (!isAdmin) {
    return <div>Accès non autorisé</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className={`
        ${isMobile ? 'fixed inset-y-0 left-0 z-40 w-64' : isTablet ? 'w-20' : 'w-64'}
        ${isMobile && !sidebarOpen ? 'transform -translate-x-full' : 'transform translate-x-0'}
        transition-transform duration-300 ease-in-out
      `}>
        <Sidebar collapsed={isTablet} />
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

        <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Gestion des Plans d'Abonnement</h1>
                  <p className="text-muted-foreground">
                    Configurez les plans tarifaires et les fonctionnalités
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Button variant="outline" onClick={loadPlans}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouveau Plan
                </Button>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total des Plans</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{plans.length}</div>
                  <p className="text-xs text-muted-foreground">
                    Plans actifs
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Prix Moyen</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${plans.length > 0 ? Math.round(plans.reduce((sum, plan) => sum + plan.price, 0) / plans.length) : 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Par mois
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Plans Actifs</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {plans.filter(plan => plan.isActive).length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Disponibles
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Plan Form Modal */}
            {showForm && (
              <Card className="mb-8">
                <CardHeader className="flex items-center justify-between">
                  <CardTitle>
                    {editingPlan ? 'Modifier le Plan' : 'Nouveau Plan d\'Abonnement'}
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={resetForm}>
                    <X className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nom du plan</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Ex: Professional"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Input
                          id="description"
                          value={formData.description}
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Description courte du plan"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="price">Prix ($)</Label>
                        <Input
                          id="price"
                          type="number"
                          value={formData.price}
                          onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) }))}
                          placeholder="29"
                          min="0"
                          step="0.01"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="billingCycle">Cycle de facturation</Label>
                        <select
                          id="billingCycle"
                          value={formData.billingCycle}
                          onChange={(e) => setFormData(prev => ({ ...prev, billingCycle: e.target.value as "monthly" | "yearly" }))}
                          className="w-full p-2 border border-gray-800 rounded-md bg-background text-foreground"
                        >
                          <option value="monthly">Mensuel</option>
                          <option value="yearly">Annuel</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="maxScans">Scans maximum par mois</Label>
                        <Input
                          id="maxScans"
                          type="number"
                          value={formData.maxScans}
                          onChange={(e) => setFormData(prev => ({ ...prev, maxScans: parseInt(e.target.value) }))}
                          placeholder="50"
                          min="-1"
                          required
                        />
                        <p className="text-xs text-muted-foreground">-1 pour illimité</p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="maxApiCalls">Appels API maximum par mois</Label>
                        <Input
                          id="maxApiCalls"
                          type="number"
                          value={formData.maxApiCalls}
                          onChange={(e) => setFormData(prev => ({ ...prev, maxApiCalls: parseInt(e.target.value) }))}
                          placeholder="1000"
                          min="0"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="maxFileSize">Taille max fichier (MB)</Label>
                        <Input
                          id="maxFileSize"
                          type="number"
                          value={formData.maxFileSize}
                          onChange={(e) => setFormData(prev => ({ ...prev, maxFileSize: parseInt(e.target.value) }))}
                          placeholder="50"
                          min="1"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="supportLevel">Niveau de support</Label>
                        <select
                          id="supportLevel"
                          value={formData.supportLevel}
                          onChange={(e) => setFormData(prev => ({ ...prev, supportLevel: e.target.value as "basic" | "priority" | "premium" }))}
                          className="w-full p-2 border border-gray-800 rounded-md bg-background text-foreground"
                        >
                          <option value="basic">Basic</option>
                          <option value="priority">Prioritaire</option>
                          <option value="premium">Premium</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="sortOrder">Ordre d'affichage</Label>
                        <Input
                          id="sortOrder"
                          type="number"
                          value={formData.sortOrder}
                          onChange={(e) => setFormData(prev => ({ ...prev, sortOrder: parseInt(e.target.value) }))}
                          placeholder="1"
                          min="1"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="isActive">Plan actif</Label>
                        <input
                          id="isActive"
                          type="checkbox"
                          checked={formData.isActive}
                          onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                          className="w-4 h-4"
                        />
                        <span className="text-sm text-muted-foreground ml-2">
                          {formData.isActive ? 'Oui' : 'Non'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Fonctionnalités</Label>
                      <div className="flex space-x-2">
                        <Input
                          value={newFeature}
                          onChange={(e) => setNewFeature(e.target.value)}
                          placeholder="Ajouter une fonctionnalité"
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                        />
                        <Button type="button" variant="outline" onClick={addFeature}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {formData.features.map((feature, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                            <span className="text-sm">{feature}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFeature(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end space-x-3">
                      <Button type="button" variant="outline" onClick={resetForm}>
                        Annuler
                      </Button>
                      <Button type="submit">
                        <Save className="h-4 w-4 mr-2" />
                        {editingPlan ? 'Mettre à jour' : 'Créer le plan'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Plans List */}
            <div className="space-y-4">
              {plans.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Aucun plan configuré</h3>
                    <p className="text-muted-foreground mb-4">
                      Commencez par créer votre premier plan d'abonnement
                    </p>
                    <Button onClick={() => setShowForm(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Créer un plan
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                plans.map((plan) => (
                  <Card key={plan.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-xl font-semibold">{plan.name}</h3>
                            <Badge variant={plan.isActive ? "default" : "secondary"}>
                              {plan.isActive ? "Actif" : "Inactif"}
                            </Badge>
                            <Badge variant="outline">
                              ${plan.price}/{plan.billingCycle === 'monthly' ? 'mois' : 'an'}
                            </Badge>
                          </div>
                          <p className="text-muted-foreground mb-4">{plan.description}</p>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Scans:</span>
                              <span className="font-medium ml-1">
                                {plan.maxScans === -1 ? 'Illimité' : plan.maxScans}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">API:</span>
                              <span className="font-medium ml-1">{plan.maxApiCalls}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Fichier:</span>
                              <span className="font-medium ml-1">{plan.maxFileSize}MB</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Support:</span>
                              <span className="font-medium ml-1 capitalize">{plan.supportLevel}</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <span className="text-sm font-medium">Fonctionnalités:</span>
                            <div className="flex flex-wrap gap-2">
                              {plan.features.map((feature, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {feature}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex space-x-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => editPlan(plan)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => togglePlanStatus(plan.id)}
                          >
                            {plan.isActive ? 'Désactiver' : 'Activer'}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deletePlan(plan.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}