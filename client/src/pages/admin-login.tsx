import * as React from "react";
import { useState, useEffect, useMemo } from "react";
import { Link, Redirect } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/use-auth";
import {
  Shield,
  Eye,
  EyeOff,
  Lock,
  User,
  AlertTriangle,
  Crown,
  Fingerprint,
  Key
} from "lucide-react";

export default function AdminLoginPage() {
  const { user, login, isLoading } = useAuth();
  const [email, setEmail] = useState("admin@cyberguarduard.ai");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimeLeft, setLockTimeLeft] = useState(0);

  // Gérer le verrouillage après 3 tentatives
  useEffect(() => {
    if (loginAttempts >= 3 && !isLocked) {
      setIsLocked(true);
      setLockTimeLeft(30);

      const timer = setInterval(() => {
        setLockTimeLeft((prev) => {
          if (prev <= 1) {
            setIsLocked(false);
            setLoginAttempts(0);
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [loginAttempts, isLocked]);

  const getDefaultCredentials = () => {
    setEmail("admin@cyberguard.ai");
    setPassword("admin123");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (isLocked) {
      setError(`Compte temporairement verrouillé. Réessayez dans ${lockTimeLeft} secondes.`);
      return;
    }

    try {
      await login(email, password);
      // La redirection sera gérée par le useMemo ci-dessus
    } catch (err: any) {
      setError(err.message || "Identifiants incorrects");
      setLoginAttempts(prev => prev + 1);

      if (loginAttempts >= 2) {
        setError("Attention : Plus qu'une tentative avant verrouillage temporaire");
      }
    }
  };

  // Vérifier si redirection nécessaire
  const shouldRedirect = useMemo(() => {
    if (user && user.role === 'admin') return "/admin";
    if (user && user.role !== 'admin') return "/dashboard";
    return null;
  }, [user]);

  // Redirection si nécessaire
  if (shouldRedirect) {
    return <Redirect to={shouldRedirect} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-red-900 to-gray-900 flex items-center justify-center">
        <div className="animate-pulse text-center">
          <Shield className="h-16 w-16 text-red-500 mx-auto mb-4 animate-spin" />
          <p className="text-red-300">Vérification des autorisations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-red-900 to-gray-900 flex items-center justify-center p-4">
      {/* Animation de fond */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-red-600/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo et titre */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-red-600 rounded-2xl shadow-2xl mb-4 border-2 border-red-500">
            <Shield className="h-12 w-12 text-white" />
          </div>
          <div className="flex items-center justify-center gap-2 mb-2">
            <Crown className="h-6 w-6 text-yellow-500" />
            <h1 className="text-3xl font-bold text-white">Accès Administrateur</h1>
            <Crown className="h-6 w-6 text-yellow-500" />
          </div>
          <p className="text-red-300">Panneau de contrôle CyberGuard AI</p>
          <div className="flex items-center justify-center gap-1 mt-2 text-xs text-red-400">
            <Fingerprint className="h-3 w-3" />
            <span>Accès sécurisé</span>
            <Key className="h-3 w-3" />
          </div>
        </div>

        {/* Carte de connexion */}
        <Card className="bg-gray-800/90 border-red-600/50 shadow-2xl backdrop-blur-sm">
          <CardHeader className="border-b border-red-900/50">
            <CardTitle className="text-red-400 text-center flex items-center justify-center gap-2">
              <Lock className="h-5 w-5" />
              Authentification requise
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6">
            {error && (
              <Alert className="mb-4 bg-red-900/50 border-red-600 text-red-200">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {isLocked && (
              <Alert className="mb-4 bg-orange-900/50 border-orange-600 text-orange-200">
                <Lock className="h-4 w-4" />
                <AlertDescription>
                  Compte verrouillé temporairement. Réessayez dans {lockTimeLeft}s
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-red-300 font-medium">
                  Email administrateur
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-gray-900/50 border-red-900/50 text-white placeholder-gray-500 focus:border-red-500 focus:ring-red-500/20"
                    placeholder="admin@cyberguard.ai"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-red-300 font-medium">
                  Mot de passe admin
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 bg-gray-900/50 border-red-900/50 text-white placeholder-gray-500 focus:border-red-500 focus:ring-red-500/20"
                    placeholder="••••••••"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-0 h-full px-3 text-gray-500 hover:text-red-400"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-medium shadow-lg transform transition-all duration-200 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLocked || isLoading}
              >
                {isLoading ? (
                  <>
                    <Shield className="mr-2 h-4 w-4 animate-spin" />
                    Vérification...
                  </>
                ) : (
                  <>
                    <Shield className="mr-2 h-4 w-4" />
                    Accéder à l'administration
                  </>
                )}
              </Button>
            </form>

            {/* Bouton d'aide */}
            <div className="mt-6 text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={getDefaultCredentials}
                className="text-red-400 hover:text-red-300 text-xs"
              >
                <Key className="mr-1 h-3 w-3" />
                Utiliser identifiants par défaut
              </Button>
            </div>

            {/* Infos de sécurité */}
            <div className="mt-6 pt-4 border-t border-red-900/50">
              <div className="text-xs text-red-400 space-y-1">
                <p>• Accès réservé au personnel autorisé uniquement</p>
                <p>• Toute tentative non autorisée sera enregistrée</p>
                <p>• 3 tentatives maximum avant verrouillage temporaire</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lien de retour */}
        <div className="mt-6 text-center">
          <Link href="/login">
            <a className="text-red-400 hover:text-red-300 text-sm underline flex items-center justify-center gap-1">
              <Shield className="h-4 w-4" />
              Retour à la connexion utilisateur
            </a>
          </Link>
        </div>

        {/* Badge de sécurité */}
        <div className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded-full animate-pulse">
          🔒 SÉCURISÉ
        </div>
      </div>
    </div>
  );
}