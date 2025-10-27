import { Request, Response, NextFunction } from 'express';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
    lastAccess: number;
  };
}

interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
}

export class RateLimiter {
  private store: Map<string, RateLimitStore>;
  private options: RateLimitOptions;

  constructor(options: Partial<RateLimitOptions> = {}) {
    this.options = {
      windowMs: 15 * 60 * 1000, // 15 minutes par défaut
      maxRequests: 100,
      message: 'Trop de requêtes. Veuillez réessayer plus tard.',
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      ...options
    };
    this.store = new Map();
  }

  private getKey(req: Request): string {
    // Récupérer la clé basée sur IP et User-Agent
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || 'unknown';
    return `${ip}:${userAgent}`;
  }

  private isRateLimited(key: string): RateLimitResult {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record) {
      // Première requête pour cette clé
      const newRecord: RateLimitStore = {
        count: 1,
        resetTime: now,
        lastAccess: now,
      };
      this.store.set(key, newRecord);
      return {
        success: true,
        limit: this.options.maxRequests - 1,
        remaining: this.options.maxRequests - 1,
        resetTime: now
      };
    }

    const windowMs = this.options.windowMs;
    const timeSinceReset = now - record.resetTime;

    // Si la fenêtre est expirée, réinitialiser le compteur
    if (timeSinceReset >= windowMs) {
      const newRecord: RateLimitStore = {
        count: 1,
        resetTime: now,
        lastAccess: now,
      };
      this.store.set(key, newRecord);
      return {
        success: true,
        limit: this.options.maxRequests - 1,
        remaining: this.options.maxRequests - 1,
        resetTime: now
      };
    }

    // Si le nombre maximum est atteint dans la fenêtre
    if (record.count >= this.options.maxRequests) {
      return {
        success: false,
        limit: this.options.maxRequests,
        remaining: 0,
        resetTime: record.resetTime + Math.ceil(windowMs / this.options.maxRequests)
      };
    }

    // Incrémenter le compteur
    record.count += 1;
    record.lastAccess = now;
    this.store.set(key, record);

    return {
      success: true,
      limit: this.options.maxRequests - record.count,
      remaining: this.options.maxRequests - record.count,
      resetTime: record.resetTime
    };
  }

  middleware(): NextFunction {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = this.getKey(req);
      const result = this.isRateLimited(key);

      // Ajouter les headers d'information de rate limit
      res.setHeader('X-RateLimit-Limit', result.limit.toString());
      res.setHeader('X-RateLimit-Remaining', result.remaining.toString());
      res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());

      if (!result.success) {
        // Loguer la tentative de dépassement
        console.warn(`Rate limit exceeded for ${key}:`, {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          limit: result.limit,
          resetTime: result.resetTime
        });

        // Envoyer une réponse 429 Too Many Requests
        res.status(429).json({
          error: this.options.message || 'Too Many Requests',
          retryAfter: Math.ceil(this.options.windowMs / 1000), // en secondes
          limit: result.limit,
          remaining: 0,
          resetTime: result.resetTime,
          timestamp: new Date().toISOString()
        });

        return;
      }

      // Si la requête réussie, réinitialiser le compteur pour les requêtes réussies si configuré
      if (result.success && this.options.skipSuccessfulRequests) {
        const resetRecord: RateLimitStore = {
          count: 0,
          resetTime: Date.now(),
          lastAccess: Date.now(),
        };
        this.store.set(key, resetRecord);
      }

      next();
    };
  }

  // Middleware personnalisable pour différents endpoints
  static create(options: Partial<RateLimitOptions> = {}) {
    return (opts: Partial<RateLimitOptions> = {}) => {
      const limiter = new RateLimiter({ ...options, ...opts });
      return limiter.middleware();
    };
  }

  // Nettoyer le stockage (optionnel pour les tests)
  static clearStore(): void {
    this.store.clear();
  }
}

export const rateLimiter = RateLimiter.create();