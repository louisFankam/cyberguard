export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

export interface LogEntry {
  timestamp: string;
  level: string;
  service: string;
  message: string;
  userId?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  responseTime?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  metadata?: Record<string, any>;
}

export interface LoggerOptions {
  service: string;
  level?: LogLevel;
  enableConsole?: boolean;
  enableFile?: boolean;
  filePath?: string;
}

class Logger {
  private options: Required<LoggerOptions>;
  private logBuffer: LogEntry[] = [];
  private bufferSize = 1000;
  private flushInterval = 5000; // 5 secondes
  private flushTimer?: NodeJS.Timeout;

  constructor(options: LoggerOptions) {
    this.options = {
      level: options.level || LogLevel.INFO,
      enableConsole: options.enableConsole !== false,
      enableFile: options.enableFile !== false,
      filePath: options.filePath || './logs/app.log',
      ...options
    };

    // Démarrer le timer de flush
    this.startFlushTimer();
  }

  /**
   * Configure le logger pour un utilisateur spécifique
   */
  user(userId: string): UserLogger {
    return new UserLogger(this, userId);
  }

  /**
   * Configure le logger pour une requête spécifique
   */
  request(requestId: string, userId?: string): RequestLogger {
    return new RequestLogger(this, requestId, userId);
  }

  /**
   * Log de niveau ERROR
   */
  error(message: string, metadata?: Record<string, any>, error?: Error): void {
    this.log(LogLevel.ERROR, message, metadata, error);
  }

  /**
   * Log de niveau WARN
   */
  warn(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, metadata);
  }

  /**
   * Log de niveau INFO
   */
  info(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, metadata);
  }

  /**
   * Log de niveau DEBUG
   */
  debug(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, metadata);
  }

  /**
   * Enregistre une entrée de log
   */
  private log(level: LogLevel, message: string, metadata?: Record<string, any>, error?: Error): void {
    if (level > this.options.level) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel[level],
      service: this.options.service,
      message,
      metadata
    };

    // Ajouter les informations d'erreur si présentes
    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack
      };
    }

    this.addToBuffer(entry);
  }

  /**
   * Ajoute une entrée au buffer
   */
  private addToBuffer(entry: LogEntry): void {
    this.logBuffer.push(entry);

    // Forcer le flush si le buffer est plein
    if (this.logBuffer.length >= this.bufferSize) {
      this.flush();
    }
  }

  /**
   * Envoie les logs vers les destinations configurées
   */
  private async flush(): Promise<void> {
    if (this.logBuffer.length === 0) {
      return;
    }

    const entries = [...this.logBuffer];
    this.logBuffer = [];

    try {
      if (this.options.enableConsole) {
        this.flushToConsole(entries);
      }

      if (this.options.enableFile) {
        await this.flushToFile(entries);
      }
    } catch (error) {
      console.error('Error flushing logs:', error);
      // Remettre les entrées dans le buffer en cas d'erreur
      this.logBuffer.unshift(...entries);
    }
  }

  /**
   * Affiche les logs dans la console
   */
  private flushToConsole(entries: LogEntry[]): void {
    entries.forEach(entry => {
      const logLine = this.formatForConsole(entry);

      switch (entry.level) {
        case 'ERROR':
          console.error(`\x1b[31m${logLine}\x1b[0m`); // Rouge
          break;
        case 'WARN':
          console.warn(`\x1b[33m${logLine}\x1b[0m`); // Jaune
          break;
        case 'INFO':
          console.log(`\x1b[36m${logLine}\x1b[0m`); // Cyan
          break;
        case 'DEBUG':
          console.debug(`\x1b[90m${logLine}\x1b[0m`); // Gris
          break;
      }
    });
  }

  /**
   * Formate une entrée pour la console
   */
  private formatForConsole(entry: LogEntry): string {
    const parts = [
      entry.timestamp,
      `[${entry.level}]`,
      entry.service
    ];

    if (entry.userId) {
      parts.push(`user:${entry.userId}`);
    }

    if (entry.requestId) {
      parts.push(`req:${entry.requestId}`);
    }

    parts.push(entry.message);

    if (entry.metadata && Object.keys(entry.metadata).length > 0) {
      parts.push(`metadata:${JSON.stringify(entry.metadata)}`);
    }

    return parts.join(' ');
  }

  /**
   * Écrit les logs dans un fichier
   */
  private async flushToFile(entries: LogEntry[]): Promise<void> {
    // Pour l'instant, on utilise un simple fallback vers console
    // Dans un environnement de production, on pourrait utiliser winston ou un autre logger
    if (this.options.enableFile) {
      entries.forEach(entry => {
        const jsonLine = JSON.stringify(entry);
        console.log(`[FILE] ${jsonLine}`);
      });
    }
  }

  /**
   * Démarre le timer de flush automatique
   */
  private startFlushTimer(): void {
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  /**
   * Arrête le logger et flush les logs restants
   */
  async stop(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    await this.flush();
  }

  /**
   * Change le niveau de log
   */
  setLevel(level: LogLevel): void {
    this.options.level = level;
  }

  /**
   * Récupère les statistiques du logger
   */
  getStats(): { bufferSize: number; totalLogs: number; logsByLevel: Record<string, number> } {
    const logsByLevel: Record<string, number> = {};

    this.logBuffer.forEach(entry => {
      logsByLevel[entry.level] = (logsByLevel[entry.level] || 0) + 1;
    });

    return {
      bufferSize: this.logBuffer.length,
      totalLogs: this.logBuffer.length,
      logsByLevel
    };
  }
}

/**
 * Logger spécialisé pour un utilisateur
 */
class UserLogger {
  constructor(
    private logger: Logger,
    private userId: string
  ) {}

  error(message: string, metadata?: Record<string, any>, error?: Error): void {
    this.logger.error(message, { ...metadata, userId: this.userId }, error);
  }

  warn(message: string, metadata?: Record<string, any>): void {
    this.logger.warn(message, { ...metadata, userId: this.userId });
  }

  info(message: string, metadata?: Record<string, any>): void {
    this.logger.info(message, { ...metadata, userId: this.userId });
  }

  debug(message: string, metadata?: Record<string, any>): void {
    this.logger.debug(message, { ...metadata, userId: this.userId });
  }

  request(requestId: string): RequestLogger {
    return new RequestLogger(this.logger, requestId, this.userId);
  }
}

/**
 * Logger spécialisé pour une requête HTTP
 */
class RequestLogger {
  constructor(
    private logger: Logger,
    private requestId: string,
    private userId?: string
  ) {}

  error(message: string, metadata?: Record<string, any>, error?: Error): void {
    this.logger.error(message, {
      ...metadata,
      requestId: this.requestId,
      userId: this.userId
    }, error);
  }

  warn(message: string, metadata?: Record<string, any>): void {
    this.logger.warn(message, {
      ...metadata,
      requestId: this.requestId,
      userId: this.userId
    });
  }

  info(message: string, metadata?: Record<string, any>): void {
    this.logger.info(message, {
      ...metadata,
      requestId: this.requestId,
      userId: this.userId
    });
  }

  debug(message: string, metadata?: Record<string, any>): void {
    this.logger.debug(message, {
      ...metadata,
      requestId: this.requestId,
      userId: this.userId
    });
  }

  /**
   * Log une requête HTTP entrante
   */
  http(method: string, url: string, ip?: string, userAgent?: string): void {
    this.info(`HTTP ${method} ${url}`, {
      method,
      url,
      ip,
      userAgent
    });
  }

  /**
   * Log une réponse HTTP
   */
  httpResponse(statusCode: number, responseTime?: number): void {
    const level = statusCode >= 400 ? 'error' : statusCode >= 300 ? 'warn' : 'info';

    if (level === 'error') {
      this.error(`HTTP Response ${statusCode}`, { statusCode, responseTime });
    } else if (level === 'warn') {
      this.warn(`HTTP Response ${statusCode}`, { statusCode, responseTime });
    } else {
      this.info(`HTTP Response ${statusCode}`, { statusCode, responseTime });
    }
  }
}

// Loggers prédéfinis pour différents services
export const authLogger = new Logger({ service: 'auth' });
export const scanLogger = new Logger({ service: 'scan' });
export const queueLogger = new Logger({ service: 'queue' });
export const apiLogger = new Logger({ service: 'api' });
export const adminLogger = new Logger({ service: 'admin' });
export const claudeLogger = new Logger({ service: 'claude' });

// Logger général
export const logger = new Logger({ service: 'app' });

// Export des types et classes
export { Logger, UserLogger, RequestLogger };

// Middleware Express pour le logging HTTP
export function requestLogger() {
  return (req: any, res: any, next: any) => {
    const startTime = Date.now();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Ajouter le requestId à la requête pour usage ultérieur
    req.requestId = requestId;

    const requestLogger = logger.request(requestId, req.session?.userId);

    // Logger la requête entrante
    requestLogger.http(req.method, req.originalUrl, req.ip, req.get('User-Agent'));

    // Intercepter la réponse pour logger la réponse
    const originalSend = res.send;
    res.send = function(data: any) {
      const responseTime = Date.now() - startTime;
      requestLogger.httpResponse(res.statusCode, responseTime);
      return originalSend.call(this, data);
    };

    next();
  };
}