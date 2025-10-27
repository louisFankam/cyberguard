import { Request, Response, NextFunction } from 'express';
import { authLogger } from '../services/logger';

export interface AutoLogoutOptions {
  maxInactivity?: number; // en millisecondes
  warningTime?: number; // temps avant déconnexion pour afficher un avertissement
  checkInterval?: number; // intervalle de vérification
  enableWarning?: boolean; // activer les avertissements
}

export class AutoLogoutManager {
  private options: Required<AutoLogoutOptions>;
  private lastActivity: Map<string, number> = new Map();
  private warnings: Map<string, boolean> = new Map();
  private cleanupInterval?: NodeJS.Timeout;

  constructor(options: AutoLogoutOptions = {}) {
    this.options = {
      maxInactivity: 30 * 60 * 1000, // 30 minutes par défaut
      warningTime: 5 * 60 * 1000, // 5 minutes avant déconnexion
      checkInterval: 60 * 1000, // vérifier chaque minute
      enableWarning: true,
      ...options
    };

    // Démarrer le nettoyage automatique
    this.startCleanup();
  }

  /**
   * Enregistre l'activité d'un utilisateur
   */
  recordActivity(req: Request): void {
    if (req.session?.userId) {
      const userId = req.session.userId;
      const now = Date.now();

      // Mettre à jour la dernière activité
      this.lastActivity.set(userId, now);

      // Réinitialiser l'avertissement si nécessaire
      if (this.warnings.get(userId)) {
        this.warnings.set(userId, false);
      }

      // Logger l'activité (debug level)
      authLogger.debug('User activity recorded', {
        userId,
        timestamp: new Date(now).toISOString()
      });
    }
  }

  /**
   * Vérifie si une session est expirée
   */
  isSessionExpired(userId: string): boolean {
    const lastActivity = this.lastActivity.get(userId);
    if (!lastActivity) return true;

    const now = Date.now();
    const inactivityTime = now - lastActivity;

    return inactivityTime > this.options.maxInactivity;
  }

  /**
   * Vérifie si un avertissement doit être envoyé
   */
  shouldWarn(userId: string): boolean {
    if (!this.options.enableWarning || this.warnings.get(userId)) {
      return false;
    }

    const lastActivity = this.lastActivity.get(userId);
    if (!lastActivity) return false;

    const now = Date.now();
    const inactivityTime = now - lastActivity;
    const warningThreshold = this.options.maxInactivity - this.options.warningTime;

    return inactivityTime >= warningThreshold && inactivityTime < this.options.maxInactivity;
  }

  /**
   * Récupère le temps restant avant déconnexion
   */
  getTimeRemaining(userId: string): number {
    const lastActivity = this.lastActivity.get(userId);
    if (!lastActivity) return 0;

    const now = Date.now();
    const inactivityTime = now - lastActivity;
    const remaining = Math.max(0, this.options.maxInactivity - inactivityTime);

    return remaining;
  }

  /**
   * Supprime un utilisateur des suivis
   */
  removeUser(userId: string): void {
    this.lastActivity.delete(userId);
    this.warnings.delete(userId);

    authLogger.debug('User removed from activity tracking', { userId });
  }

  /**
   * Démarre le processus de nettoyage automatique
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.options.checkInterval);
  }

  /**
   * Nettoie les sessions expirées
   */
  private cleanup(): void {
    const now = Date.now();
    let expiredCount = 0;
    let warningCount = 0;

    for (const [userId, lastActivity] of this.lastActivity.entries()) {
      const inactivityTime = now - lastActivity;

      // Vérifier si la session est expirée
      if (inactivityTime > this.options.maxInactivity) {
        this.removeUser(userId);
        expiredCount++;
        continue;
      }

      // Vérifier si un avertissement doit être envoyé
      if (this.shouldWarn(userId)) {
        this.warnings.set(userId, true);
        warningCount++;

        authLogger.info('User activity warning - approaching timeout', {
          userId,
          inactivityTime,
          remainingTime: this.getTimeRemaining(userId)
        });
      }
    }

    if (expiredCount > 0 || warningCount > 0) {
      authLogger.info('Auto-logout cleanup completed', {
        expiredSessions: expiredCount,
        warningsSent: warningCount,
        totalTrackedUsers: this.lastActivity.size
      });
    }
  }

  /**
   * Arrête le gestionnaire
   */
  stop(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }

    this.lastActivity.clear();
    this.warnings.clear();

    authLogger.info('Auto-logout manager stopped');
  }

  /**
   * Récupère les statistiques
   */
  getStats(): {
    trackedUsers: number;
    activeWarnings: number;
    averageInactivityTime: number;
  } {
    const now = Date.now();
    const inactivityTimes = Array.from(this.lastActivity.values())
      .map(lastActivity => now - lastActivity);

    const averageInactivityTime = inactivityTimes.length > 0
      ? inactivityTimes.reduce((sum, time) => sum + time, 0) / inactivityTimes.length
      : 0;

    return {
      trackedUsers: this.lastActivity.size,
      activeWarnings: Array.from(this.warnings.values()).filter(Boolean).length,
      averageInactivityTime
    };
  }
}

// Instance globale du gestionnaire
export const autoLogoutManager = new AutoLogoutManager({
  maxInactivity: 30 * 60 * 1000, // 30 minutes
  warningTime: 5 * 60 * 1000, // 5 minutes
  checkInterval: 60 * 1000, // 1 minute
  enableWarning: true
});

/**
 * Middleware pour enregistrer l'activité
 */
export function activityTracker() {
  return (req: Request, res: Response, next: NextFunction) => {
    // Enregistrer l'activité au début de la requête
    autoLogoutManager.recordActivity(req);

    // Interceptor pour la réponse
    const originalSend = res.send;
    res.send = function(data: any) {
      // Enregistrer à nouveau l'activité après la réponse
      autoLogoutManager.recordActivity(req);
      return originalSend.call(this, data);
    };

    next();
  };
}

/**
 * Middleware pour vérifier l'expiration de session
 */
export function sessionValidator() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.session?.userId) {
      const userId = req.session.userId;

      // Vérifier si la session est expirée
      if (autoLogoutManager.isSessionExpired(userId)) {
        authLogger.info('Session expired - auto logout', {
          userId,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });

        // Détruire la session
        req.session.destroy((err) => {
          if (err) {
            authLogger.error('Error destroying expired session', { userId }, err);
          }
        });

        // Retourner une erreur 401 avec un message spécifique
        return res.status(401).json({
          message: 'Session expired due to inactivity',
          code: 'SESSION_EXPIRED',
          maxInactivity: autoLogoutManager['options'].maxInactivity,
          redirect: '/login'
        });
      }

      // Ajouter des headers pour le frontend
      const timeRemaining = autoLogoutManager.getTimeRemaining(userId);
      res.setHeader('X-Session-Timeout', timeRemaining.toString());

      if (autoLogoutManager.shouldWarn(userId)) {
        res.setHeader('X-Session-Warning', 'true');
        res.setHeader('X-Session-Warning-Time', (5 * 60 * 1000).toString()); // 5 minutes
      }
    }

    next();
  };
}