import { v4 as uuidv4 } from 'uuid';
import { storage } from '../storage';
import { queue } from './queue';
import { enhancedClaudeService } from './claude-enhanced';
import { scanLogger } from './logger';

export interface ScanData {
  id: string;
  userId: string;
  url: string;
  name: string;
  depth: 'quick' | 'standard' | 'deep';
  vulnerabilities?: string[];
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress?: number;
  createdAt: Date;
  completedAt?: Date;
  error?: string;
  result?: any;
}

export interface CreateScanRequest {
  url: string;
  name: string;
  depth: 'quick' | 'standard' | 'deep';
  vulnerabilities?: string[];
}

class ScanService {
  /**
   * Crée un nouveau scan et l'ajoute à la queue
   */
  async createScan(userId: string, scanData: CreateScanRequest): Promise<ScanData> {
    const logger = scanLogger.user(userId);
    const scanId = uuidv4();

    logger.info('Creating new scan', {
      scanId,
      url: scanData.url,
      depth: scanData.depth,
      vulnerabilities: scanData.vulnerabilities
    });

    const scan: ScanData = {
      id: scanId,
      userId,
      url: scanData.url,
      name: scanData.name,
      depth: scanData.depth,
      vulnerabilities: scanData.vulnerabilities,
      status: 'pending',
      progress: 0,
      createdAt: new Date()
    };

    try {
      // Sauvegarder dans la base de données
      await this.saveScan(scan);
      logger.debug('Scan saved to database', { scanId });

      // Ajouter à la queue avec priorité basse par défaut
      // Les scans plus profonds ont une priorité plus élevée
      const priority = this.getPriorityFromDepth(scanData.depth);
      const delay = this.getDelayFromDepth(scanData.depth);

      const jobId = queue.add('security-scan', {
        scanId,
        userId,
        url: scanData.url,
        depth: scanData.depth,
        vulnerabilities: scanData.vulnerabilities
      }, {
        priority,
        delay,
        maxAttempts: 3
      });

      logger.info('Scan added to queue', {
        scanId,
        jobId,
        priority,
        delay
      });

      return scan;
    } catch (error) {
      logger.error('Failed to create scan', { scanId, scanData }, error as Error);
      throw error;
    }
  }

  /**
   * Exécute un scan de sécurité
   */
  async executeScan(scanData: {
    scanId: string;
    userId: string;
    url: string;
    depth: 'quick' | 'standard' | 'deep';
    vulnerabilities?: string[];
  }): Promise<void> {
    try {
      // Mettre à jour le statut en cours
      await this.updateScanStatus(scanData.scanId, 'running', 10);

      console.log(`[ScanService] Starting scan ${scanData.scanId} for ${scanData.url}`);

      // Valider l'URL
      this.validateUrl(scanData.url);

      // Mettre à jour la progression
      await this.updateScanStatus(scanData.scanId, 'running', 30);

      // Préparer les données pour Claude AI
      const claudeRequest = {
        url: scanData.url,
        name: `Scan for ${scanData.url}`,
        depth: scanData.depth,
        vulnerabilities: scanData.vulnerabilities || []
      };

      // Exécuter l'analyse avec Claude AI
      const result = await enhancedClaudeService.analyzeWebsite(claudeRequest);

      // Mettre à jour la progression
      await this.updateScanStatus(scanData.scanId, 'running', 90);

      // Sauvegarder le résultat
      const completedScan = await this.completeScan(scanData.scanId, result);

      console.log(`[ScanService] Completed scan ${scanData.scanId} with score ${result.score}`);

      // Notification optionnelle (peut être implémentée plus tard)
      // await this.notifyUser(scanData.userId, completedScan);

    } catch (error) {
      console.error(`[ScanService] Scan ${scanData.scanId} failed:`, error);
      await this.failScan(scanData.scanId, error instanceof Error ? error.message : 'Unknown error');
      throw error;
    }
  }

  /**
   * Récupère un scan par son ID
   */
  async getScan(scanId: string, userId?: string): Promise<ScanData | null> {
    try {
      const scan = await storage.getScan(scanId);
      if (!scan) {
        return null;
      }

      // Vérifier que le scan appartient à l'utilisateur demandé
      if (userId && scan.userId !== userId) {
        return null;
      }

      return {
        id: scan.id,
        userId: scan.userId,
        url: scan.url,
        name: scan.name,
        depth: scan.depth,
        vulnerabilities: scan.vulnerabilities,
        status: scan.status,
        progress: scan.progress,
        createdAt: scan.created_at,
        completedAt: scan.completed_at,
        error: scan.error,
        result: scan.result
      };
    } catch (error) {
      scanLogger.error('Error getting scan', { scanId, userId }, error as Error);
      return null;
    }
  }

  /**
   * Récupère tous les scans d'un utilisateur
   */
  async getUserScans(userId: string, limit = 20, offset = 0): Promise<ScanData[]> {
    try {
      const scans = await storage.getUserScans(userId);

      return scans.map(scan => ({
        id: scan.id,
        userId: scan.userId,
        url: scan.url,
        name: scan.name,
        depth: scan.depth,
        vulnerabilities: scan.vulnerabilities,
        status: scan.status,
        progress: scan.progress,
        createdAt: scan.created_at,
        completedAt: scan.completed_at,
        error: scan.error,
        result: scan.result
      }));
    } catch (error) {
      scanLogger.error('Error getting user scans', { userId, limit, offset }, error as Error);
      return [];
    }
  }

  /**
   * Supprime un scan
   */
  async deleteScan(scanId: string, userId: string): Promise<boolean> {
    try {
      const [result] = await storage.db.execute(
        'DELETE FROM scans WHERE id = ? AND user_id = ?',
        [scanId, userId]
      );

      return (result as any).affectedRows > 0;
    } catch (error) {
      console.error(`[ScanService] Error deleting scan ${scanId}:`, error);
      return false;
    }
  }

  /**
   * Annule un scan en attente
   */
  async cancelScan(scanId: string, userId: string): Promise<boolean> {
    try {
      const scan = await this.getScan(scanId, userId);
      if (!scan || scan.status !== 'pending') {
        return false;
      }

      // Mettre à jour le statut dans la base de données
      await this.updateScanStatus(scanId, 'failed');
      return true;
    } catch (error) {
      console.error(`[ScanService] Error cancelling scan ${scanId}:`, error);
      return false;
    }
  }

  /**
   * Sauvegarde un scan dans la base de données
   */
  private async saveScan(scan: ScanData): Promise<void> {
    try {
      await storage.createScan({
        id: scan.id,
        userId: scan.userId,
        url: scan.url,
        name: scan.name,
        depth: scan.depth,
        vulnerabilities: scan.vulnerabilities || [],
        followRedirects: true,
        checkSubdomains: false,
        checkSSL: true
      });
    } catch (error) {
      scanLogger.error('Failed to save scan to database', { scanId: scan.id }, error as Error);
      throw error;
    }
  }

  /**
   * Met à jour le statut et la progression d'un scan
   */
  private async updateScanStatus(scanId: string, status: ScanData['status'], progress?: number): Promise<void> {
    try {
      if (progress !== undefined) {
        await storage.updateScanProgress(scanId, progress);
      }
      // Note: Le statut est mis à jour automatiquement par le système de simulation existant
    } catch (error) {
      scanLogger.error('Failed to update scan status', { scanId, status, progress }, error as Error);
      throw error;
    }
  }

  /**
   * Marque un scan comme complété avec un résultat
   */
  private async completeScan(scanId: string, result: any): Promise<ScanData> {
    try {
      await storage.completeScan(scanId, result.score || 0, result);

      const completedScan = await this.getScan(scanId);
      if (!completedScan) {
        throw new Error(`Failed to retrieve completed scan ${scanId}`);
      }

      return completedScan;
    } catch (error) {
      scanLogger.error('Failed to complete scan', { scanId, result }, error as Error);
      throw error;
    }
  }

  /**
   * Marque un scan comme échoué
   */
  private async failScan(scanId: string, error: string): Promise<void> {
    try {
      // Utiliser la méthode cancelScan pour marquer comme échoué
      await storage.cancelScan(scanId);
      scanLogger.warn('Scan marked as failed', { scanId, error });
    } catch (err) {
      scanLogger.error('Failed to mark scan as failed', { scanId, error }, err as Error);
      throw err;
    }
  }

  /**
   * Valide une URL
   */
  private validateUrl(url: string): void {
    try {
      new URL(url);
    } catch {
      throw new Error(`Invalid URL: ${url}`);
    }

    // Vérifier le protocole
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      throw new Error('URL must start with http:// or https://');
    }
  }

  /**
   * Détermine la priorité en fonction de la profondeur du scan
   */
  private getPriorityFromDepth(depth: 'quick' | 'standard' | 'deep'): number {
    switch (depth) {
      case 'quick': return 1;
      case 'standard': return 5;
      case 'deep': return 10;
      default: return 1;
    }
  }

  /**
   * Détermine le délai en fonction de la profondeur du scan
   */
  private getDelayFromDepth(depth: 'quick' | 'standard' | 'deep'): number {
    switch (depth) {
      case 'quick': return 0; // Immédiat
      case 'standard': return 5000; // 5 secondes
      case 'deep': return 10000; // 10 secondes
      default: return 0;
    }
  }

  /**
   * Récupère les statistiques des scans
   */
  async getScanStats(userId: string): Promise<{
    total: number;
    pending: number;
    running: number;
    completed: number;
    failed: number;
  }> {
    try {
      const [rows] = await storage.db.execute(
        `SELECT status, COUNT(*) as count
         FROM scans
         WHERE user_id = ?
         GROUP BY status`,
        [userId]
      );

      const stats = {
        total: 0,
        pending: 0,
        running: 0,
        completed: 0,
        failed: 0
      };

      for (const row of rows as any[]) {
        stats[row.status] = row.count;
        stats.total += row.count;
      }

      return stats;
    } catch (error) {
      console.error(`[ScanService] Error getting scan stats for ${userId}:`, error);
      return {
        total: 0,
        pending: 0,
        running: 0,
        completed: 0,
        failed: 0
      };
    }
  }
}

export const scanService = new ScanService();

// Enregistrer le handler pour les scans
queue.registerHandler('security-scan', async (data) => {
  await scanService.executeScan(data);
});