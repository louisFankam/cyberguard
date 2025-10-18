import { storage } from '../storage';
import type { AdminLog, SystemMetrics, AdminConfig, User } from '@shared/schema';

export class AdminService {
  // Gestion des logs admin
  async logAdminAction(
    adminId: string,
    action: string,
    targetId?: string,
    targetType?: string,
    details?: any,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await storage.createAdminLog({
      adminId,
      action: action as any,
      targetId,
      targetType: targetType as any,
      details,
      ipAddress,
      userAgent
    });
  }

  // Méthodes pour les utilisateurs
  async getAllUsers(filters?: {
    search?: string;
    role?: string;
    isActive?: boolean;
  }): Promise<User[]> {
    return await storage.getAllUsers(filters);
  }

  async updateUserRole(userId: string, role: string, adminId: string): Promise<User> {
    await this.logAdminAction(adminId, 'user_updated', userId, 'user', { role });
    return await storage.updateUserRole(userId, role);
  }

  async toggleUserStatus(userId: string, adminId: string): Promise<User> {
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const newStatus = !user.isActive;
    const action = newStatus ? 'user_activated' : 'user_deactivated';

    await this.logAdminAction(adminId, action, userId, 'user', { isActive: newStatus });
    return await storage.toggleUserStatus(userId);
  }

  async deleteUser(userId: string, adminId: string): Promise<void> {
    await this.logAdminAction(adminId, 'user_deleted', userId, 'user');
    await storage.deleteUser(userId);
  }

  async getUserStats(userId: string): Promise<{ scanCount: number; lastLogin?: Date }> {
    return await storage.getUserStats(userId);
  }

  // Méthodes pour les scans
  async cancelScan(scanId: string, adminId: string): Promise<void> {
    await this.logAdminAction(adminId, 'scan_cancelled', scanId, 'scan');
    await storage.cancelScan(scanId);
  }

  async getAllScans(filters?: {
    userId?: string;
    status?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<any[]> {
    return await storage.getAllScans(filters);
  }

  // Configuration système
  async getConfig(category?: string): Promise<AdminConfig[]> {
    return await storage.getConfig(category);
  }

  async updateConfig(key: string, value: string, adminId: string): Promise<void> {
    await this.logAdminAction(adminId, 'config_updated', '', 'config', { key, value });
    await storage.updateConfig(key, value, adminId);
  }

  // Métriques système
  async getSystemMetrics(period: '1h' | '24h' | '7d' | '30d' = '24h'): Promise<SystemMetrics[]> {
    return await storage.getSystemMetrics(period);
  }

  async recordSystemMetrics(metrics: {
    cpuUsage?: number;
    memoryUsage?: number;
    diskUsage?: number;
    activeConnections?: number;
    claudeApiCalls?: number;
    claudeApiCosts?: number;
    errorRate?: number;
    responseTime?: number;
  }): Promise<void> {
    const now = new Date();

    await storage.recordSystemMetrics({
      ...metrics,
      timestamp: now
    });
  }

  async getGlobalStats(): Promise<{
    totalUsers: number;
    totalScans: number;
    activeUsers: number;
    scansToday: number;
    claudeApiCalls: number;
    claudeApiCosts: number;
    errorRate: number;
  }> {
    return await storage.getGlobalStats();
  }

  // Récupération des logs admin
  async getAdminLogs(filters?: {
    adminId?: string;
    action?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<AdminLog[]> {
    return await storage.getAdminLogs(filters);
  }

  // Vérification des permissions admin
  async isAdmin(userId: string): Promise<boolean> {
    const user = await storage.getUser(userId);
    return user?.role === 'admin';
  }

  // Nettoyage des anciennes données
  async cleanupOldMetrics(daysToKeep: number = 30): Promise<void> {
    const db = (storage as any).db;
    await db.execute(`
      DELETE FROM system_metrics
      WHERE timestamp < DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [daysToKeep]);
  }

  async cleanupOldLogs(daysToKeep: number = 90): Promise<void> {
    const db = (storage as any).db;
    await db.execute(`
      DELETE FROM admin_logs
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [daysToKeep]);
  }
}

export const adminService = new AdminService();