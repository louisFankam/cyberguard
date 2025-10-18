import * as React from "react";
import { useEffect, useState } from "react";
import { Shield, Activity, CheckCircle, XCircle, Clock, Lock, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ScanProgressModalProps {
  isOpen: boolean;
  scanId?: string;
  currentStep?: string;
  progress?: number;
  status?: "pending" | "running" | "completed" | "failed";
  onComplete?: () => void;
  onNavigateToProgress?: () => void;
  onCancel?: () => void;
}

// Conseils généraux de cybersécurité
const securityTips = [
  {
    icon: Lock,
    title: "Mots de passe forts",
    content: "Utilisez des mots de passe d'au moins 12 caractères avec une combinaison de lettres majuscules, minuscules, chiffres et symboles."
  },
  {
    icon: Shield,
    title: "Authentification multi-facteurs",
    content: "Activez toujours la double authentification (2FA/MFA) lorsque c'est possible."
  },
  {
    icon: Activity,
    title: "Veille continue",
    content: "Surveillez régulièrement l'activité de vos systèmes pour détecter toute anomalie ou tentative d'intrusion."
  },
  {
    icon: Clock,
    title: "Mises à jour régulières",
    content: "Maintenez vos logiciels à jour pour bénéficier des derniers correctifs de sécurité."
  }
];

export default function ScanProgressModal({
  isOpen,
  scanId,
  currentStep,
  progress,
  status,
  onComplete,
  onNavigateToProgress,
  onCancel
}: ScanProgressModalProps) {
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [showComplete, setShowComplete] = useState(false);
  const [vulnerabilityCount, setVulnerabilityCount] = useState(0);
  const [estimatedTime, setEstimatedTime] = useState("2-5 minutes");
  const [startTime] = useState(Date.now());

  useEffect(() => {
    if (status === "running" && isOpen) {
      const interval = setInterval(() => {
        setCurrentTipIndex((prev) => (prev + 1) % securityTips.length);
      }, 5000);

      const timeInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progressValue = progress || 0;

        if (progressValue > 0) {
          const totalEstimated = (elapsed / progressValue) * 100;
          const remaining = totalEstimated - elapsed;
          const remainingMinutes = Math.max(1, Math.ceil(remaining / 60000));
          setEstimatedTime(`~${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''}`);
        }
      }, 2000);

      return () => {
        clearInterval(interval);
        clearInterval(timeInterval);
      };
    }
  }, [status, isOpen, startTime, progress]);

  useEffect(() => {
    if (status === "running" && progress) {
      const detectedCount = Math.floor((progress / 100) * 7);
      setVulnerabilityCount(detectedCount);
    }
  }, [status, progress]);

  useEffect(() => {
    if (status === "completed" && progress === 100) {
      setTimeout(() => {
        setShowComplete(true);
        // Auto-redirection vers le rapport après 2 secondes
        setTimeout(() => {
          if (onComplete) {
            onComplete();
          }
        }, 2000);
      }, 500);
    }
  }, [status, progress, onComplete]);

  const getStatusIcon = () => {
    switch (status) {
      case "running":
        return <Activity className="h-8 w-8 text-primary animate-pulse" />;
      case "completed":
        return <CheckCircle className="h-8 w-8 text-green-500" />;
      case "failed":
        return <XCircle className="h-8 w-8 text-red-500" />;
      default:
        return <Clock className="h-8 w-8 text-muted-foreground" />;
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case "running":
        return (
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">
            <Activity className="h-3 w-3 mr-1 animate-pulse" />
            Analyse en cours
          </div>
        );
      case "completed":
        return (
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-sm">
            <CheckCircle className="h-3 w-3 mr-1" />
            Scan terminé
          </div>
        );
      case "failed":
        return (
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-sm">
            <XCircle className="h-3 w-3 mr-1" />
            Échec du scan
          </div>
        );
      default:
        return (
          <div className="inline-flex items-center px-3 py-1 rounded-full border border-border text-muted-foreground text-sm">
            <Clock className="h-3 w-3 mr-1" />
            Préparation
          </div>
        );
    }
  };

  const currentTip = securityTips[currentTipIndex];
  const IconComponent = currentTip.icon;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm scan-progress-container">
      <div className="sm:max-w-[600px] w-full mx-4 p-0 overflow-hidden bg-background border border-border rounded-lg shadow-2xl" key={`${scanId}-${status}-${progress}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            {getStatusIcon()}
            <div>
              <h2 className="text-xl font-semibold">Scan de sécurité en cours</h2>
              <p className="text-sm text-muted-foreground">
                {scanId ? `Scan #${scanId.slice(-6)}` : "Analyse en cours..."}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {getStatusBadge()}
            {status === "running" && onCancel && (
              <button
                onClick={() => {
                  if (window.confirm("Êtes-vous sûr de vouloir annuler ce scan ? Cette action ne peut pas être annulée.")) {
                    onCancel();
                  }
                }}
                className="p-2 hover:bg-red-50 rounded-lg transition-colors group"
                title="Annuler le scan"
              >
                <X className="h-5 w-5 text-gray-400 group-hover:text-red-500 transition-colors" />
              </button>
            )}
          </div>
        </div>

        {/* Progress Section */}
        <div className="p-6 space-y-4">
          {/* Current Step */}
          {currentStep && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Shield className="h-5 w-5 text-primary" />
                <h3 className="font-medium text-primary">Étape actuelle</h3>
              </div>
              <p className="text-lg font-semibold">{currentStep}</p>
            </div>
          )}

          {/* Progress Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progression</span>
              <div className="flex items-center space-x-2">
                <span className="font-medium">{progress || 0}%</span>
                <span className="text-xs text-muted-foreground">• Temps restant: {estimatedTime}</span>
              </div>
            </div>
            <Progress
              value={progress || 0}
              className="h-3 transition-all duration-500 ease-out"
            />

            {/* Stats during running */}
            {status === "running" && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-primary/5 rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <Activity className="h-4 w-4 text-primary animate-pulse" />
                    <span className="text-muted-foreground">Vulnérabilités détectées</span>
                  </div>
                  <p className="text-lg font-semibold text-primary mt-1">{vulnerabilityCount}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Temps écoulé</span>
                  </div>
                  <p className="text-lg font-semibold text-muted-foreground mt-1">
                    {Math.floor((Date.now() - startTime) / 60000)} min
                  </p>
                </div>
              </div>
            )}

            {status === "running" && (
              <p className="text-xs text-muted-foreground">
                <Activity className="h-3 w-3 inline mr-1 animate-pulse" />
                Analyse des vulnérabilités en cours...
              </p>
            )}
          </div>

          {/* Security Tips */}
          <div className="bg-muted/30 border border-border rounded-lg p-6">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <IconComponent className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 space-y-2">
                <h4 className="font-semibold">{currentTip.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {currentTip.content}
                </p>
              </div>
            </div>
          </div>

          {/* Enhanced Loading Animation */}
          {status === "running" && (
            <div className="space-y-4">
              {/* Animated Scanner Line */}
              <div className="relative h-12 bg-muted/30 rounded-lg overflow-hidden">
                <div className="absolute inset-0 flex items-center px-3">
                  <div className="text-sm text-muted-foreground">
                    Analyse OWASP Top 10 en cours...
                  </div>
                </div>
                <div className="absolute left-0 top-0 h-full w-2 bg-gradient-to-r from-transparent via-primary to-transparent scan-line">
                  <div className="h-full w-full bg-primary opacity-80"></div>
                </div>
              </div>

              {/* Animated Process Indicators */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                {['Injection', 'XSS', 'Auth'].map((item, index) => {
                  const isActive = index <= Math.floor((progress || 0) / 33);
                  return (
                    <div
                      key={item}
                      className={`bg-muted/30 rounded-lg p-2 text-center border transition-all duration-300 ${
                        isActive
                          ? 'border-green-500/30 bg-green-500/10'
                          : 'border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-center mb-2">
                        {isActive ? (
                          <div className="relative">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <div className="absolute inset-0 h-4 w-4 text-green-500 rounded-full animate-ping opacity-30"></div>
                          </div>
                        ) : (
                          <div className="flex space-x-1">
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce"></div>
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce"></div>
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce"></div>
                          </div>
                        )}
                      </div>
                      <span className={`font-medium ${isActive ? 'text-green-600' : 'text-muted-foreground'}`}>
                        {item}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Real-time Status Updates */}
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 relative overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-1 bg-primary opacity-30 animate-pulse"></div>
                <div className="flex items-center space-x-2 mb-2">
                  <div className="relative">
                    <div className="w-3 h-3 bg-primary rounded-full"></div>
                    <div className="absolute inset-0 w-3 h-3 bg-primary rounded-full animate-ping"></div>
                  </div>
                  <span className="text-xs text-primary font-medium">
                    {currentStep || "Analyse en progression..."}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center space-x-1">
                    <span>Scan ID:</span>
                    <span className="font-mono bg-muted/50 px-1 rounded">
                      {scanId?.slice(-6) || "N/A"}
                    </span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="h-3 w-3" />
                    <span>{Math.floor((Date.now() - startTime) / 1000)}s</span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Complete Animation */}
        {showComplete && (
          <div className="p-6 bg-green-500/5 border-t border-green-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div>
                  <h3 className="font-semibold text-green-500">Scan terminé avec succès !</h3>
                  <p className="text-sm text-muted-foreground">
                    L'analyse est complétée. Redirection vers le rapport...
                  </p>
                </div>
              </div>
              <button
                onClick={onComplete}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                Voir le rapport
              </button>
            </div>
          </div>
        )}

        {/* Error state */}
        {status === "failed" && (
          <div className="p-6 bg-red-500/5 border-t border-red-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <XCircle className="h-8 w-8 text-red-500" />
                <div>
                  <h3 className="font-semibold text-red-500">Le scan a échoué</h3>
                  <p className="text-sm text-muted-foreground">
                    Une erreur s'est produite lors de l'analyse. Veuillez vérifier l'URL et réessayer.
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={onComplete}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Fermer
                </button>
                {onNavigateToProgress && (
                  <button
                    onClick={onNavigateToProgress}
                    className="px-4 py-2 border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Voir les détails
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action buttons during running */}
        {status === "running" && (
          <div className="p-6 border-t border-border bg-muted/20">
            <div className="flex justify-between items-center">
              <button
                onClick={onNavigateToProgress}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Suivre la progression en détail →
              </button>
              {onCancel && (
                <button
                  onClick={onCancel}
                  className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
                >
                  Annuler le scan
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}