import * as React from "react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useResponsive } from "@/hooks/use-responsive";
import {
  Check,
  X,
  Star,
  Zap,
  Shield,
  Crown,
  ArrowRight,
  CheckCircle
} from "lucide-react";
import { DEFAULT_PLANS, SubscriptionPlan } from "@shared/schema";

export default function PricingPage() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [isYearly, setIsYearly] = useState(false);

  const handleSubscribe = (planName: string) => {
    if (!user) {
      window.location.href = '/signup';
      return;
    }
    // TODO: Integrate with payment provider
    console.log(`Subscribe to ${planName} plan`);
  };

  const plans = DEFAULT_PLANS.map(plan => ({
    ...plan,
    price: isYearly && plan.price > 0 ? plan.price * 10 : plan.price,
    billingCycle: isYearly && plan.price > 0 ? 'yearly' as const : plan.billingCycle
  }));

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case 'Starter':
        return <Shield className="h-8 w-8" />;
      case 'Professional':
        return <Zap className="h-8 w-8" />;
      case 'Enterprise':
        return <Crown className="h-8 w-8" />;
      default:
        return <Shield className="h-8 w-8" />;
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'Starter':
        return 'from-blue-500 to-blue-600';
      case 'Professional':
        return 'from-purple-500 to-purple-600';
      case 'Enterprise':
        return 'from-amber-500 to-amber-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const isPopular = (planName: string) => planName === 'Professional';

  const features = [
    {
      name: "Scans de sécurité mensuels",
      starter: "5",
      professional: "50",
      enterprise: "Illimités"
    },
    {
      name: "Appels API mensuels",
      starter: "100",
      professional: "1,000",
      enterprise: "5,000+"
    },
    {
      name: "Taille max des fichiers",
      starter: "10 MB",
      professional: "50 MB",
      enterprise: "500 MB"
    },
    {
      name: "Détection de vulnérabilités",
      starter: "Basique",
      professional: "Avancée",
      enterprise: "Enterprise"
    },
    {
      name: "Support client",
      starter: "Email",
      professional: "Email prioritaire",
      enterprise: "Dédié"
    },
    {
      name: "Rétention des rapports",
      starter: "7 jours",
      professional: "30 jours",
      enterprise: "Illimitée"
    },
    {
      name: "Configurations personnalisées",
      starter: false,
      professional: true,
      enterprise: true
    },
    {
      name: "Accès API",
      starter: false,
      professional: true,
      enterprise: true
    },
    {
      name: "Analyses avancées",
      starter: false,
      professional: false,
      enterprise: true
    },
    {
      name: "Intégrations personnalisées",
      starter: false,
      professional: false,
      enterprise: true
    },
    {
      name: "SLA garanti",
      starter: false,
      professional: false,
      enterprise: true
    },
    {
      name: "Options en marque blanche",
      starter: false,
      professional: false,
      enterprise: true
    }
  ];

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

        <main className="flex-1 overflow-y-auto bg-background">
          {/* Header */}
          <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto text-center">
              <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
                Plans Tarifaires
              </Badge>
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Choisissez votre plan
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                Sélectionnez le plan qui correspond le mieux à vos besoins.
                Commencez gratuitement et évoluez au fur et à mesure.
              </p>

              {/* Billing Toggle */}
              <div className="flex items-center justify-center space-x-4">
                <Label htmlFor="billing-toggle" className={!isYearly ? 'font-medium' : 'text-muted-foreground'}>
                  Mensuel
                </Label>
                <Switch
                  id="billing-toggle"
                  checked={isYearly}
                  onCheckedChange={setIsYearly}
                />
                <Label htmlFor="billing-toggle" className={isYearly ? 'font-medium' : 'text-muted-foreground'}>
                  Annuel
                  <span className="ml-2 text-sm text-green-600 font-medium">
                    Économisez 2 mois
                  </span>
                </Label>
              </div>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                {plans.map((plan, index) => (
                  <Card
                    key={plan.name}
                    className={`relative ${
                      isPopular(plan.name!)
                        ? 'ring-2 ring-primary shadow-2xl scale-105'
                        : 'shadow-lg'
                    } transition-all duration-300 hover:shadow-xl`}
                  >
                    {isPopular(plan.name!) && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-gradient-to-r from-primary to-primary/80 text-white px-4 py-1 flex items-center space-x-1">
                          <Star className="h-4 w-4 fill-current" />
                          <span>Plus Populaire</span>
                        </Badge>
                      </div>
                    )}

                    <CardHeader className="text-center pb-6">
                      <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${getPlanColor(plan.name!)} flex items-center justify-center text-white`}>
                        {getPlanIcon(plan.name!)}
                      </div>
                      <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                      <p className="text-muted-foreground">{plan.description}</p>

                      <div className="mt-6">
                        <div className="flex items-baseline justify-center">
                          <span className="text-4xl font-bold">
                            ${plan.price}
                          </span>
                          <span className="text-muted-foreground ml-2">
                            /{plan.billingCycle === 'monthly' ? 'mois' : 'an'}
                          </span>
                        </div>
                        {plan.price === 0 && (
                          <p className="text-sm text-green-600 font-medium mt-2">
                            Pour toujours
                          </p>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <Button
                        className={`w-full py-6 text-lg ${
                          isPopular(plan.name!)
                            ? 'bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70'
                            : ''
                        }`}
                        variant={plan.name === 'Starter' ? 'outline' : 'default'}
                        onClick={() => handleSubscribe(plan.name!)}
                      >
                        {user ? (
                          plan.price === 0 ? (
                            "Commencer gratuitement"
                          ) : (
                            "S'abonner"
                          )
                        ) : (
                          "S'inscrire"
                        )}
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>

                      <div className="space-y-3">
                        {plan.features.map((feature, featureIndex) => (
                          <div key={featureIndex} className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Feature Comparison Table */}
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl text-center">
                    Comparaison détaillée des fonctionnalités
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-4 px-6 font-medium">Fonctionnalité</th>
                          <th className="text-center py-4 px-6">
                            <div className="flex flex-col items-center">
                              <Shield className="h-6 w-6 text-blue-500 mb-2" />
                              <span className="font-medium">Starter</span>
                            </div>
                          </th>
                          <th className="text-center py-4 px-6">
                            <div className="flex flex-col items-center">
                              <Zap className="h-6 w-6 text-purple-500 mb-2" />
                              <span className="font-medium">Professional</span>
                            </div>
                          </th>
                          <th className="text-center py-4 px-6">
                            <div className="flex flex-col items-center">
                              <Crown className="h-6 w-6 text-amber-500 mb-2" />
                              <span className="font-medium">Enterprise</span>
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {features.map((feature, index) => (
                          <tr key={index} className="border-b hover:bg-muted/30">
                            <td className="py-4 px-6 font-medium">{feature.name}</td>
                            <td className="py-4 px-6 text-center">
                              {typeof feature.starter === 'boolean' ? (
                                feature.starter ? (
                                  <Check className="h-5 w-5 text-green-500 mx-auto" />
                                ) : (
                                  <X className="h-5 w-5 text-red-500 mx-auto" />
                                )
                              ) : (
                                <span className="text-sm">{feature.starter}</span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-center">
                              {typeof feature.professional === 'boolean' ? (
                                feature.professional ? (
                                  <Check className="h-5 w-5 text-green-500 mx-auto" />
                                ) : (
                                  <X className="h-5 w-5 text-red-500 mx-auto" />
                                )
                              ) : (
                                <span className="text-sm">{feature.professional}</span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-center">
                              {typeof feature.enterprise === 'boolean' ? (
                                feature.enterprise ? (
                                  <Check className="h-5 w-5 text-green-500 mx-auto" />
                                ) : (
                                  <X className="h-5 w-5 text-red-500 mx-auto" />
                                )
                              ) : (
                                <span className="text-sm">{feature.enterprise}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* FAQ Section */}
              <div className="mt-16 text-center">
                <h2 className="text-3xl font-bold mb-8">
                  Questions fréquentes
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2">Puis-je changer de plan ?</h3>
                      <p className="text-muted-foreground text-sm">
                        Oui, vous pouvez mettre à niveau ou downgrade votre plan à tout moment.
                        Les changements prennent effet immédiatement.
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2">Y a-t-il un engagement ?</h3>
                      <p className="text-muted-foreground text-sm">
                        Non, vous pouvez annuler votre abonnement à tout moment.
                        Pas de frais de résiliation.
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2">Quels modes de paiement ?</h3>
                      <p className="text-muted-foreground text-sm">
                        Nous acceptons les cartes de crédit, PayPal et les virements bancaires
                        pour les plans Enterprise.
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2">Support technique ?</h3>
                      <p className="text-muted-foreground text-sm">
                        Le support est inclus dans tous les plans, avec des temps de réponse
                        variables selon votre abonnement.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}