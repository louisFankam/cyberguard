import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Bot, Clock, FileText, Smartphone, Lock, Check, Star, Zap, Crown } from "lucide-react";
import { DEFAULT_PLANS } from "@shared/schema";
export default function LandingPage() {
  const features = [
    {
      icon: Bot,
      title: "Détection par IA",
      description: "Algorithmes avancés d'apprentissage automatique qui détectent les vulnérabilités que les scanners traditionnels manquent.",
      points: ["Modèles d'apprentissage profond", "Reconnaissance de schémas", "Détection zero-day"]
    },
    {
      icon: Shield,
      title: "Couverture OWASP Top 10",
      description: "Analyse complète de toutes les vulnérabilités OWASP Top 10 avec des guides de correction détaillés.",
      points: ["Attaques par injection", "Failles d'authentification", "Exposition de données sensibles"]
    },
    {
      icon: Clock,
      title: "Surveillance en Temps Réel",
      description: "Suivez la progression de votre analyse en temps réel avec des mises à jour détaillées à chaque étape.",
      points: ["Suivi en direct", "Notifications instantanées", "Décomposition étape par étape"]
    },
    {
      icon: FileText,
      title: "Rapports Détaillés",
      description: "Rapports complets avec classement de sévérité, exemples de code et recommandations de correction.",
      points: ["Export PDF/JSON", "Résumés exécutifs", "Détails techniques"]
    },
    {
      icon: Smartphone,
      title: "Design Mobile-First",
      description: "Accédez à votre tableau de bord de sécurité depuis n'importe quel appareil avec notre interface responsive.",
      points: ["Design responsive", "Optimisé pour tactile", "Chargement rapide"]
    },
    {
      icon: Lock,
      title: "Convivial pour Développeurs",
      description: "Intégrez avec votre pipeline CI/CD grâce à notre API et notre support de webhooks.",
      points: ["API REST", "Notifications webhook", "Outils CLI"]
    }
  ];

  const steps = [
    { number: 1, title: "Inscription", description: "Créez votre compte gratuit en quelques secondes" },
    { number: 2, title: "Entrez l'URL", description: "Fournissez l'URL de votre site web à analyser" },
    { number: 3, title: "Lancez l'Analyse", description: "L'IA analyse les vulnérabilités OWASP" },
    { number: 4, title: "Obtenez le Rapport", description: "Examinez les résultats et corrigez les problèmes" }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold gradient-text">CyberGuard AI</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-primary transition-colors font-medium">Fonctionnalités</a>
              <a href="#how-it-works" className="text-muted-foreground hover:text-primary transition-colors font-medium">Comment ça Marche</a>
              <a href="#pricing" className="text-muted-foreground hover:text-primary transition-colors font-medium">Tarifs</a>
              <Link href="/login" className="text-muted-foreground hover:text-primary font-medium">
                <a>Connexion</a>
              </Link>
              <Link href="/signup">
                <a>
                  <Button className="glow-orange" data-testid="button-signup">Commencer Gratuitement</Button>
                </a>
              </Link>
            </div>
            
            <button className="md:hidden text-foreground" data-testid="button-mobile-menu">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="py-20 lg:py-32 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center space-x-2 bg-card border border-border rounded-full px-4 py-2 mb-8">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
              <span className="text-sm text-muted-foreground">Analyse de Sécurité par IA</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold mb-6 leading-tight">
              Sécurisez Votre Site Web<br/>
              <span className="gradient-text">Contre les Menaces OWASP</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto mb-12">
              Analyse de vulnérabilités automatisée propulsée par l'IA. Détectez et corrigez les problèmes de sécurité avant que les pirates ne les exploitent. Conformité OWASP Top 10 simplifiée.
              <br/><span className="text-primary font-semibold">100% GRATUIT - Aucune carte de crédit requise</span>
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
              <Link href="/signup">
                <a>
                  <Button size="lg" className="glow-orange text-lg px-8 py-4" data-testid="button-start-free-scan">
                    Lancer l'Analyse Gratuite
                    <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Button>
                </a>
              </Link>
              <Button variant="outline" size="lg" className="text-lg px-8 py-4" data-testid="button-watch-demo">
                <svg className="mr-2 h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Voir la Démo
              </Button>
            </div>
            
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">10K+</div>
                <div className="text-sm text-muted-foreground">Analyses Terminées</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">99.9%</div>
                <div className="text-sm text-muted-foreground">Taux de Précision</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">24/7</div>
                <div className="text-sm text-muted-foreground">Surveillance</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">&lt; 5min</div>
                <div className="text-sm text-muted-foreground">Temps Moyen d'Analyse</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 bg-card/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Suite de Sécurité Complète</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Propulsée par l'IA et conçue pour les applications web modernes
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-card border-border card-hover">
                <CardContent className="p-8">
                  <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center mb-6">
                    <feature.icon className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground mb-4">
                    {feature.description}
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {feature.points.map((point, pointIndex) => (
                      <li key={pointIndex} className="flex items-center space-x-2">
                        <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Comment ça Marche</h2>
            <p className="text-lg text-muted-foreground">Commencez en quelques minutes avec notre processus simple en 4 étapes</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {step.number}
                </div>
                <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 bg-card/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Plans Tarifaires</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Choisissez le plan parfait pour vos besoins de sécurité. Commencez gratuitement, passez au premium quand vous êtes prêt.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Starter Plan */}
            <Card className="relative h-full bg-card border-border card-hover">
              <CardContent className="p-8 h-full flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Starter</h3>
                    <p className="text-muted-foreground text-sm">Parfait pour les petits projets</p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline">
                    <span className="text-4xl font-bold">FREE</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Pour toujours</p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {[
                    "3 security scans per month",
                    "Basic vulnerability detection", 
                    "Email support",
                    "7-day report retention",
                    "Community forum access"
                  ].map((feature, index) => (
                    <li key={index} className="flex items-center space-x-3">
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link href="/signup">
                  <a>
                    <Button className="w-full" variant="outline">
                      Commencer Gratuitement
                    </Button>
                  </a>
                </Link>
              </CardContent>
            </Card>

            {/* Professional Plan */}
            <Card className="relative h-full bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20 card-hover shadow-lg shadow-primary/10">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <div className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-semibold flex items-center space-x-2">
                  <Star className="h-4 w-4" />
                  <span>Plus Populaire</span>
                </div>
              </div>
              <CardContent className="p-8 h-full flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">{DEFAULT_PLANS[0]?.name || "Professional"}</h3>
                    <p className="text-muted-foreground text-sm">{DEFAULT_PLANS[0]?.description || "Idéal pour les professionnels"}</p>
                  </div>
                  <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center">
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline">
                    <span className="text-4xl font-bold">${DEFAULT_PLANS[0]?.price || 29}</span>
                    <span className="text-muted-foreground text-sm">/mois</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Facturé mensuellement</p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {DEFAULT_PLANS[0]?.features?.map((feature, index) => (
                    <li key={index} className="flex items-center space-x-3">
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button className="w-full glow-orange">
                  Passer en Premium
                </Button>
              </CardContent>
            </Card>

            {/* Enterprise Plan */}
            <Card className="relative h-full bg-gradient-to-br from-secondary/5 to-secondary/10 border-secondary/20 card-hover shadow-lg shadow-secondary/10">
              <CardContent className="p-8 h-full flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">{DEFAULT_PLANS[1]?.name || "Enterprise"}</h3>
                    <p className="text-muted-foreground text-sm">{DEFAULT_PLANS[1]?.description || "Solution complète entreprise"}</p>
                  </div>
                  <div className="w-12 h-12 bg-secondary/20 rounded-lg flex items-center justify-center">
                    <Crown className="h-6 w-6 text-secondary" />
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline">
                    <span className="text-4xl font-bold">${DEFAULT_PLANS[1]?.price || 99}</span>
                    <span className="text-muted-foreground text-sm">/mois</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Facturé mensuellement</p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {DEFAULT_PLANS[1]?.features?.map((feature, index) => (
                    <li key={index} className="flex items-center space-x-3">
                      <Check className="h-5 w-5 text-secondary flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button className="w-full" variant="secondary">
                  Contacter le Ventes
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Comparison Table */}
          <div className="mt-16 text-center">
            <h3 className="text-2xl font-bold mb-8">Comparez les Fonctionnalités</h3>
            <div className="bg-card border border-border rounded-lg p-6 max-w-4xl mx-auto">
              <div className="grid grid-cols-4 gap-6 text-sm">
                <div className="font-semibold">Fonctionnalité</div>
                <div className="text-center font-semibold">Starter</div>
                <div className="text-center font-semibold">Professional</div>
                <div className="text-center font-semibold">Enterprise</div>
              </div>

              <div className="grid grid-cols-4 gap-6 text-sm py-4 border-t border-border">
                <div>Scans par mois</div>
                <div className="text-center">5</div>
                <div className="text-center">50</div>
                <div className="text-center">∞</div>
              </div>

              <div className="grid grid-cols-4 gap-6 text-sm py-4 border-t border-border">
                <div>Appels API par mois</div>
                <div className="text-center">100</div>
                <div className="text-center">1,000</div>
                <div className="text-center">5,000</div>
              </div>

              <div className="grid grid-cols-4 gap-6 text-sm py-4 border-t border-border">
                <div>Taille max fichier</div>
                <div className="text-center">10MB</div>
                <div className="text-center">50MB</div>
                <div className="text-center">500MB</div>
              </div>

              <div className="grid grid-cols-4 gap-6 text-sm py-4 border-t border-border">
                <div>Support</div>
                <div className="text-center">Email</div>
                <div className="text-center">Prioritaire</div>
                <div className="text-center">Dédié</div>
              </div>

              <div className="grid grid-cols-4 gap-6 text-sm py-4 border-t border-border">
                <div>Rétention rapports</div>
                <div className="text-center">7 jours</div>
                <div className="text-center">30 jours</div>
                <div className="text-center">Illimité</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary/10 to-primary/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Prêt à Sécuriser Votre Site Web ?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Rejoignez des milliers de développeurs qui protègent leurs applications avec notre scanner de sécurité <span className="text-primary font-semibold">100% GRATUIT</span>
          </p>
          <Link href="/signup">
            <a>
              <Button size="lg" className="glow-orange text-lg px-8 py-4" data-testid="button-start-free-scan-cta">
                Lancez l'Analyse Maintenant - C'est Gratuit !
                <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Button>
            </a>
          </Link>
          <p className="text-sm text-muted-foreground mt-4">
            ✓ Aucune carte de crédit requise &nbsp; ✓ Analyses illimitées &nbsp; ✓ Analyse OWASP complète
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold gradient-text">CyberGuard AI</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Analyse de sécurité par IA pour les applications web modernes.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Produit</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-primary transition-colors">Fonctionnalités</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">API</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Documentation</a></li>
                <li><a href="/my-scans" className="hover:text-primary transition-colors">Mes Analyses</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Entreprise</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">À Propos</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Carrières</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Légal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Confidentialité</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Conditions</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Sécurité</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Conformité</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 CyberGuard AI. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
