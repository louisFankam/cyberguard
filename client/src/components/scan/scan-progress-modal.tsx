import * as React from "react";
import { useEffect, useState } from "react";
import { Shield, CheckCircle, XCircle, Clock, Lock, X, Sparkles } from "lucide-react";

interface ScanProgressModalProps {
  isOpen: boolean;
  scanId?: string;
  currentStep?: string;
  status?: "pending" | "running" | "completed" | "failed";
  onComplete?: () => void;
  onCancel?: () => void;
  scanUrl?: string;
}

// Conseils de sécurité simples
const securityTips = [
  {
    icon: Lock,
    title: "Sécurité des mots de passe",
    content: "Utilisez toujours des mots de passe uniques et complexes pour chaque service."
  },
  {
    icon: Shield,
    title: "Mises à jour régulières",
    content: "Maintenez vos systèmes et logiciels à jour pour vous protéger contre les vulnérabilités connues."
  },
  {
    icon: Clock,
    title: "Surveillance active",
    content: "Surveillez régulièrement l'activité de vos applications pour détecter les comportements suspects."
  }
];

export default function ScanProgressModal({
  isOpen,
  scanId,
  currentStep,
  status,
  onComplete,
  onCancel,
  scanUrl
}: ScanProgressModalProps) {
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [showComplete, setShowComplete] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [scanStarted, setScanStarted] = useState(false);

  useEffect(() => {
    if (status === "running" && isOpen && !scanStarted) {
      setScanStarted(true);
      // Fait tourner les conseils toutes les 4 secondes
      const interval = setInterval(() => {
        setCurrentTipIndex((prev) => (prev + 1) % securityTips.length);
      }, 4000);

      return () => clearInterval(interval);
    }
  }, [status, isOpen, scanStarted]);

  useEffect(() => {
    if (status === "completed" && isOpen) {
      // Affiche l'animation de succès
      setTimeout(() => {
        setShowComplete(true);
      }, 500);

      // Compte à rebours pour la redirection
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownInterval);
            if (onComplete) {
              onComplete();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdownInterval);
    }
  }, [status, isOpen, onComplete]);

  const currentTip = securityTips[currentTipIndex];
  const IconComponent = currentTip.icon;

  if (!isOpen) return null;

  // État de succès avec redirection
  if (showComplete) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-background rounded-xl shadow-2xl border border-border p-8 max-w-md w-full mx-4 text-center animate-in slide-in-from-bottom-4 duration-300">
          <div className="mb-6">
            <div className="relative inline-flex">
              <CheckCircle className="h-16 w-16 text-green-500" />
              <Sparkles className="h-8 w-8 text-yellow-400 absolute -top-2 -right-2 animate-pulse" />
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-3 text-green-600">
            Scan terminé avec succès !
          </h2>

          <p className="text-muted-foreground mb-6">
            L'analyse de <span className="font-mono text-sm bg-muted px-2 py-1 rounded">{scanUrl}</span> est complétée.
          </p>

          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-center space-x-2 text-green-600 dark:text-green-400">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Redirection automatique dans {countdown} secondes...</span>
            </div>
          </div>

          <button
            onClick={onComplete}
            className="w-full px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
          >
            Voir le rapport maintenant
          </button>
        </div>
      </div>
    );
  }

  // État d'erreur
  if (status === "failed") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-background rounded-xl shadow-2xl border border-border p-8 max-w-md w-full mx-4 text-center">
          <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />

          <h2 className="text-2xl font-bold mb-3 text-red-600">
            Le scan a échoué
          </h2>

          <p className="text-muted-foreground mb-6">
            Une erreur s'est produite lors de l'analyse. Veuillez vérifier l'URL et réessayer.
          </p>

          <div className="space-y-3">
            <button
              onClick={onComplete}
              className="w-full px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
            >
              Fermer
            </button>

            {onCancel && (
              <button
                onClick={onCancel}
                className="w-full px-6 py-3 border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition-colors font-medium"
              >
                Réessayer
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // État de scan en cours
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-background rounded-xl shadow-2xl border border-border p-8 max-w-lg w-full mx-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="relative inline-flex mb-4">
            <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
              <Shield className="h-8 w-8 text-primary animate-pulse" />
            </div>
            {status === "running" && (
              <div className="absolute inset-0 h-16 w-16 bg-primary/20 rounded-full animate-ping"></div>
            )}
          </div>

          <h2 className="text-2xl font-bold mb-2">Scan de sécurité en cours</h2>
          <p className="text-muted-foreground">
            Analyse de <span className="font-mono text-sm bg-muted px-2 py-1 rounded">{scanUrl || "l'URL"}</span>
          </p>
        </div>

        {/* Animation simple */}
        {status === "running" && (
          <div className="mb-8">
            <div className="flex justify-center space-x-2 mb-4">
              {[0, 1, 2, 3, 4].map((dot) => (
                <div
                  key={dot}
                  className="w-3 h-3 bg-primary rounded-full animate-bounce"
                  style={{ animationDelay: `${dot * 150}ms` }}
                />
              ))}
            </div>

            <p className="text-center text-sm text-muted-foreground animate-pulse">
              {currentStep || "Analyse des vulnérabilités en cours..."}
            </p>
          </div>
        )}

        {/* Conseil de sécurité */}
        <div className="bg-muted/30 rounded-lg p-6 mb-6">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
              <IconComponent className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold mb-1">{currentTip.title}</h4>
              <p className="text-sm text-muted-foreground">
                {currentTip.content}
              </p>
            </div>
          </div>
        </div>

        {/* Bouton d'annulation */}
        {status === "running" && onCancel && (
          <button
            onClick={() => {
              if (window.confirm("Êtes-vous sûr de vouloir annuler ce scan ?")) {
                onCancel();
              }
            }}
            className="w-full px-6 py-3 border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition-colors font-medium"
          >
            Annuler le scan
          </button>
        )}
      </div>
    </div>
  );
}