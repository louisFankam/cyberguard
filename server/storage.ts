import type { User, InsertUser, Scan, InsertScan, VulnerabilityFinding, AdminLog, SystemMetrics, AdminConfig } from "@shared/schema";
import { userSchema, scanSchema, vulnerabilityFindingSchema } from "@shared/schema";
import mysql from "mysql2/promise";
import { MigrationService } from "./services/migrationService";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  validateUser(email: string, password: string): Promise<User | null>;
  updateUserProfile(id: string, data: { name: string; company?: string }): Promise<User>;
  updateUserPassword(id: string, newPassword: string): Promise<void>;
  deleteUser(id: string): Promise<void>;
  updateUserRole(id: string, role: string): Promise<User>;
  toggleUserStatus(id: string): Promise<User>;
  getAllUsers(filters?: { search?: string; role?: string; isActive?: boolean }): Promise<User[]>;
  getUserStats(userId: string): Promise<{ scanCount: number; lastLogin?: Date }>;

  // User settings methods
  getUserSettings(userId: string): Promise<any>;
  updateUserSettings(userId: string, settings: any): Promise<any>;

  // Scan methods
  createScan(scan: InsertScan & { userId: string }): Promise<Scan>;
  getScan(id: string): Promise<Scan | undefined>;
  getUserScans(userId: string): Promise<Scan[]>;
  getAllScans(filters?: { userId?: string; status?: string; dateFrom?: Date; dateTo?: Date }): Promise<Scan[]>;
  updateScanProgress(id: string, progress: number): Promise<void>;
  completeScan(id: string, score: number, results: any): Promise<void>;
  deleteScan(id: string): Promise<void>;
  cancelScan(id: string): Promise<void>;

  // Vulnerability findings
  createVulnerabilityFinding(finding: Omit<VulnerabilityFinding, "id" | "createdAt">): Promise<VulnerabilityFinding>;
  getScanFindings(scanId: string): Promise<VulnerabilityFinding[]>;

  // Admin methods
  createAdminLog(log: Omit<AdminLog, "id" | "createdAt">): Promise<void>;
  getAdminLogs(filters?: { adminId?: string; action?: string; dateFrom?: Date; dateTo?: Date }): Promise<AdminLog[]>;
  recordSystemMetrics(metrics: Omit<SystemMetrics, "id" | "timestamp">): Promise<void>;
  getSystemMetrics(period?: '1h' | '24h' | '7d' | '30d'): Promise<SystemMetrics[]>;
  getConfig(category?: string): Promise<AdminConfig[]>;
  updateConfig(key: string, value: string, adminId: string): Promise<void>;
  getGlobalStats(): Promise<{
    totalUsers: number;
    totalScans: number;
    activeUsers: number;
    scansToday: number;
    claudeApiCalls: number;
    claudeApiCosts: number;
    errorRate: number;
  }>;
}

export class MySqlStorage implements IStorage {
  private db: mysql.Pool;

  constructor() {
    // Don't initialize in constructor - wait for init() method
  }

  private initializeConnection() {
    if (this.db) return; // Already initialized

    this.db = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'cyberguard',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }

  async init() {
    this.initializeConnection();
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        company VARCHAR(255),
        role ENUM('admin', 'analyst', 'premium', 'basic') DEFAULT 'basic',
        is_active BOOLEAN DEFAULT TRUE,
        last_login TIMESTAMP NULL,
        scan_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add missing columns to existing users table
    try {
      // Check table structure first
      const [columns] = await this.db.execute("SHOW COLUMNS FROM users") as any[];
      const existingColumns = columns.map((col: any) => col.Field);

      if (!existingColumns.includes('role')) {
        await this.db.execute("ALTER TABLE users ADD COLUMN role ENUM('admin', 'analyst', 'premium', 'basic') DEFAULT 'basic'");
      }
      if (!existingColumns.includes('is_active')) {
        await this.db.execute("ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE");
      }
      if (!existingColumns.includes('last_login')) {
        await this.db.execute("ALTER TABLE users ADD COLUMN last_login TIMESTAMP NULL");
      }
      if (!existingColumns.includes('scan_count')) {
        await this.db.execute("ALTER TABLE users ADD COLUMN scan_count INT DEFAULT 0");
      }
    } catch (error) {
      // Columns might already exist, ignore errors
      console.log('Columns might already exist or could not be added:', error);
    }

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS scans (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        user_id VARCHAR(36) NOT NULL,
        url TEXT NOT NULL,
        name VARCHAR(255),
        status ENUM('pending', 'running', 'completed', 'failed') DEFAULT 'pending',
        progress INT DEFAULT 0,
        score INT,
        depth ENUM('quick', 'standard', 'deep') DEFAULT 'standard',
        vulnerabilities JSON,
        results JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS vulnerability_findings (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        scan_id VARCHAR(36) NOT NULL,
        owasp_id VARCHAR(10) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        severity ENUM('low', 'medium', 'high', 'critical') NOT NULL,
        status ENUM('pending', 'in_progress', 'passed', 'failed') NOT NULL,
        recommendations JSON,
        technical_details JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
      )
    `);

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS user_settings (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        user_id VARCHAR(36) NOT NULL UNIQUE,
        email_notifications BOOLEAN DEFAULT true,
        scan_completed BOOLEAN DEFAULT true,
        scan_failed BOOLEAN DEFAULT true,
        security_alerts BOOLEAN DEFAULT true,
        weekly_reports BOOLEAN DEFAULT false,
        session_timeout VARCHAR(10) DEFAULT '30',
        api_access_enabled BOOLEAN DEFAULT false,
        default_scan_depth ENUM('quick', 'standard', 'deep') DEFAULT 'standard',
        auto_retries INT DEFAULT 3,
        scan_timeout VARCHAR(10) DEFAULT '15',
        concurrent_scans INT DEFAULT 2,
        theme VARCHAR(20) DEFAULT 'dark',
        language VARCHAR(10) DEFAULT 'fr',
        date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
        compact_mode BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Tables pour l'administration
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS admin_logs (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        admin_id VARCHAR(36) NOT NULL,
        action ENUM('user_login', 'user_blocked', 'scan_cancelled', 'config_updated', 'system_restart', 'error_fixed') NOT NULL,
        target_id VARCHAR(36),
        target_type ENUM('user', 'scan', 'system', 'config'),
        details JSON,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS system_metrics (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        cpu_usage DECIMAL(5,2),
        memory_usage DECIMAL(5,2),
        disk_usage DECIMAL(5,2),
        active_connections INT,
        total_scans_today INT,
        active_users INT,
        claude_api_calls INT,
        claude_api_costs DECIMAL(10,4),
        error_rate DECIMAL(5,2),
        response_time DECIMAL(8,2),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_timestamp (timestamp)
      )
    `);

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS admin_config (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        \`key\` VARCHAR(255) NOT NULL UNIQUE,
        value TEXT NOT NULL,
        type ENUM('string', 'number', 'boolean', 'json') NOT NULL,
        category ENUM('system', 'security', 'api', 'email', 'features') NOT NULL,
        description TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        updated_by VARCHAR(36) NOT NULL,
        FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Créer utilisateur de démo
    const bcrypt = await import('bcrypt');
    const hashedPassword = await bcrypt.hash("password123", 10);
    
    await this.db.execute(`
      INSERT IGNORE INTO users (id, email, password, name, company, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      'demo-uuid',
      'demo@cyberguard.ai',
      hashedPassword,
      'Demo User',
      'CyberGuard AI',
      'basic'
    ]);

    // Créer utilisateur admin (vous)
    const adminHashedPassword = await bcrypt.hash("admin123", 10);

    // First try to update existing admin user
    const [existingAdmin] = await this.db.execute(
      'SELECT id FROM users WHERE email = ?',
      ['admin@cyberguard.ai']
    ) as any[];

    if (existingAdmin.length > 0) {
      // Update existing user to be admin
      await this.db.execute(`
        UPDATE users SET
          password = ?,
          name = ?,
          company = ?,
          role = 'admin',
          is_active = TRUE
        WHERE email = ?
      `, [
        adminHashedPassword,
        'Administrator',
        'CyberGuard AI',
        'admin@cyberguard.ai'
      ]);
    } else {
      // Create new admin user
      await this.db.execute(`
        INSERT IGNORE INTO users (id, email, password, name, company, role)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        'admin-uuid',
        'admin@cyberguard.ai',
        adminHashedPassword,
        'Administrator',
        'CyberGuard AI',
        'admin'
      ]);
    }

    // Insérer les configurations par défaut
    const defaultConfigs = [
      // Système
      ['max_scans_per_user', '10', 'number', 'system', 'Nombre maximum de scans par utilisateur'],
      ['session_timeout_minutes', '30', 'number', 'system', 'Durée de session en minutes'],
      ['enable_registration', 'true', 'boolean', 'system', 'Autoriser les nouvelles inscriptions'],
      ['maintenance_mode', 'false', 'boolean', 'system', 'Mode maintenance'],

      // API
      ['claude_api_key', '', 'string', 'api', 'Clé API Claude'],
      ['claude_model', 'claude-3-sonnet', 'string', 'api', 'Modèle Claude par défaut'],
      ['claude_max_tokens', '4000', 'number', 'api', 'Tokens maximum par requête'],
      ['claude_temperature', '0.1', 'number', 'api', 'Température Claude'],

      // Email
      ['smtp_host', '', 'string', 'email', 'Serveur SMTP'],
      ['smtp_port', '587', 'number', 'email', 'Port SMTP'],
      ['smtp_user', '', 'string', 'email', 'Utilisateur SMTP'],
      ['smtp_from_email', 'noreply@cyberguard.ai', 'string', 'email', 'Email d\'envoi'],
      ['enable_email_notifications', 'true', 'boolean', 'email', 'Activer les notifications email'],

      // Features
      ['enable_pdf_reports', 'true', 'boolean', 'features', 'Activer les rapports PDF'],
      ['enable_real_time_scans', 'true', 'boolean', 'features', 'Activer les scans en temps réel'],
      ['max_concurrent_scans', '5', 'number', 'features', 'Scans simultanés maximum'],
      ['scan_timeout_seconds', '300', 'number', 'features', 'Timeout des scans en secondes'],

      // Sécurité
      ['max_login_attempts', '5', 'number', 'security', 'Tentatives de connexion max'],
      ['lockout_duration_minutes', '15', 'number', 'security', 'Durée de blocage en minutes'],
      ['require_email_verification', 'false', 'boolean', 'security', 'Vérification email requise'],
      ['enable_2fa', 'false', 'boolean', 'security', 'Authentification 2 facteurs']
    ];

    for (const [key, value, type, category, description] of defaultConfigs) {
      await this.db.execute(`
        INSERT IGNORE INTO admin_config (\`key\`, value, type, category, description, updated_by)
        VALUES (?, ?, ?, ?, ?, 'admin-uuid')
      `, [key, value, type, category, description]);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const [rows] = await this.db.execute('SELECT * FROM users WHERE id = ?', [id]) as any[];
    if (!rows[0]) return undefined;

    const row = rows[0];
    return userSchema.parse({
      id: row.id,
      email: row.email,
      password: row.password,
      name: row.name,
      company: row.company,
      role: row.role,
      isActive: Boolean(row.is_active),
      lastLogin: row.last_login ? new Date(row.last_login) : undefined,
      scanCount: row.scan_count,
      created_at: row.created_at
    });
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [rows] = await this.db.execute('SELECT * FROM users WHERE email = ?', [email]) as any[];
    if (!rows[0]) return undefined;

    const row = rows[0];
    return userSchema.parse({
      id: row.id,
      email: row.email,
      password: row.password,
      name: row.name,
      company: row.company,
      role: row.role,
      isActive: Boolean(row.is_active),
      lastLogin: row.last_login ? new Date(row.last_login) : undefined,
      scanCount: row.scan_count,
      created_at: row.created_at
    });
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

    // Hash the password before storing
    const bcrypt = await import('bcrypt');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(user.password, saltRounds);

    await this.db.execute(
      'INSERT INTO users (id, email, password, name, company) VALUES (?, ?, ?, ?, ?)',
      [id, user.email, hashedPassword, user.name, user.company || null]
    );
    return await this.getUser(id) as User;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;

    const bcrypt = await import('bcrypt');
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  async updateUserProfile(id: string, data: { name: string; company?: string }): Promise<User> {
    await this.db.execute(
      'UPDATE users SET name = ?, company = ? WHERE id = ?',
      [data.name, data.company || null, id]
    );

    const updatedUser = await this.getUser(id);
    if (!updatedUser) {
      throw new Error('Failed to update user profile');
    }
    return updatedUser;
  }

  async updateUserPassword(id: string, newPassword: string): Promise<void> {
    const bcrypt = await import('bcrypt');
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.db.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, id]
    );
  }

  async deleteUser(id: string): Promise<void> {
    // Start a transaction to ensure all related data is deleted
    const connection = await this.db.getConnection();
    try {
      await connection.beginTransaction();

      // Delete user settings
      await connection.execute('DELETE FROM user_settings WHERE user_id = ?', [id]);

      // Delete all vulnerability findings for this user's scans
      await connection.execute(`
        DELETE vf FROM vulnerability_findings vf
        INNER JOIN scans s ON vf.scan_id = s.id
        WHERE s.user_id = ?
      `, [id]);

      // Delete all scans for this user
      await connection.execute('DELETE FROM scans WHERE user_id = ?', [id]);

      // Delete the user
      await connection.execute('DELETE FROM users WHERE id = ?', [id]);

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getUserSettings(userId: string): Promise<any> {
    const [rows] = await this.db.execute('SELECT * FROM user_settings WHERE user_id = ?', [userId]) as any[];

    if (rows.length === 0) {
      // Create default settings for user
      await this.updateUserSettings(userId, {
        emailNotifications: true,
        scanCompleted: true,
        scanFailed: true,
        securityAlerts: true,
        weeklyReports: false,
        sessionTimeout: "30",
        apiAccessEnabled: false,
        defaultScanDepth: "standard",
        autoRetries: 3,
        scanTimeout: "15",
        concurrentScans: 2,
        theme: "dark",
        language: "fr",
        dateFormat: "DD/MM/YYYY",
        compactMode: false
      });
      return await this.getUserSettings(userId);
    }

    const row = rows[0];
    return {
      emailNotifications: Boolean(row.email_notifications),
      scanCompleted: Boolean(row.scan_completed),
      scanFailed: Boolean(row.scan_failed),
      securityAlerts: Boolean(row.security_alerts),
      weeklyReports: Boolean(row.weekly_reports),
      sessionTimeout: row.session_timeout,
      apiAccessEnabled: Boolean(row.api_access_enabled),
      defaultScanDepth: row.default_scan_depth,
      autoRetries: row.auto_retries,
      scanTimeout: row.scan_timeout,
      concurrentScans: row.concurrent_scans,
      theme: row.theme,
      language: row.language,
      dateFormat: row.date_format,
      compactMode: Boolean(row.compact_mode)
    };
  }

  async updateUserSettings(userId: string, settings: any): Promise<any> {
    // Convert camelCase to snake_case for database
    const dbSettings = {
      email_notifications: settings.emailNotifications ?? true,
      scan_completed: settings.scanCompleted ?? true,
      scan_failed: settings.scanFailed ?? true,
      security_alerts: settings.securityAlerts ?? true,
      weekly_reports: settings.weeklyReports ?? false,
      session_timeout: settings.sessionTimeout ?? "30",
      api_access_enabled: settings.apiAccessEnabled ?? false,
      default_scan_depth: settings.defaultScanDepth ?? "standard",
      auto_retries: settings.autoRetries ?? 3,
      scan_timeout: settings.scanTimeout ?? "15",
      concurrent_scans: settings.concurrentScans ?? 2,
      theme: settings.theme ?? "dark",
      language: settings.language ?? "fr",
      date_format: settings.dateFormat ?? "DD/MM/YYYY",
      compact_mode: settings.compactMode ?? false
    };

    await this.db.execute(`
      INSERT INTO user_settings (
        user_id, email_notifications, scan_completed, scan_failed,
        security_alerts, weekly_reports, session_timeout, api_access_enabled,
        default_scan_depth, auto_retries, scan_timeout, concurrent_scans,
        theme, language, date_format, compact_mode
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        email_notifications = VALUES(email_notifications),
        scan_completed = VALUES(scan_completed),
        scan_failed = VALUES(scan_failed),
        security_alerts = VALUES(security_alerts),
        weekly_reports = VALUES(weekly_reports),
        session_timeout = VALUES(session_timeout),
        api_access_enabled = VALUES(api_access_enabled),
        default_scan_depth = VALUES(default_scan_depth),
        auto_retries = VALUES(auto_retries),
        scan_timeout = VALUES(scan_timeout),
        concurrent_scans = VALUES(concurrent_scans),
        theme = VALUES(theme),
        language = VALUES(language),
        date_format = VALUES(date_format),
        compact_mode = VALUES(compact_mode)
    `, [
      userId,
      dbSettings.email_notifications,
      dbSettings.scan_completed,
      dbSettings.scan_failed,
      dbSettings.security_alerts,
      dbSettings.weekly_reports,
      dbSettings.session_timeout,
      dbSettings.api_access_enabled,
      dbSettings.default_scan_depth,
      dbSettings.auto_retries,
      dbSettings.scan_timeout,
      dbSettings.concurrent_scans,
      dbSettings.theme,
      dbSettings.language,
      dbSettings.date_format,
      dbSettings.compact_mode
    ]);

    return await this.getUserSettings(userId);
  }

  async createScan(scanData: InsertScan & { userId: string }): Promise<Scan> {
    const id = `scan_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    // Store vulnerabilities as JSON string, not comma-separated
    const vulnerabilitiesJson = JSON.stringify(scanData.vulnerabilities || []);
    
    await this.db.execute(
      `INSERT INTO scans (id, user_id, url, name, depth, vulnerabilities, follow_redirects, check_subdomains, check_ssl) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, 
        scanData.userId, 
        scanData.url, 
        scanData.name || null, 
        scanData.depth, 
        vulnerabilitiesJson,
        scanData.followRedirects ?? true,
        scanData.checkSubdomains ?? false,
        scanData.checkSSL ?? true
      ]
    );
    
    // Return the scan directly without querying the DB again to avoid JSON parsing issues
    return {
      id,
      userId: scanData.userId,
      url: scanData.url,
      name: scanData.name || null,
      status: "pending",
      progress: 0,
      depth: scanData.depth,
      vulnerabilities: scanData.vulnerabilities || [],
      followRedirects: scanData.followRedirects ?? true,
      checkSubdomains: scanData.checkSubdomains ?? false,
      checkSSL: scanData.checkSSL ?? true,
      created_at: new Date()
    } as Scan;
  }

  async getScan(id: string): Promise<Scan | undefined> {
    const [rows] = await this.db.execute('SELECT * FROM scans WHERE id = ?', [id]) as any[];
    if (rows[0]) {
      // Handle vulnerabilities parsing - might be JSON, comma-separated string, or other types
      let vulnerabilities;
      try {
        // First ensure we have a string, then try JSON parsing
        const vulnStr = rows[0].vulnerabilities ? String(rows[0].vulnerabilities) : '[]';
        vulnerabilities = JSON.parse(vulnStr);
      } catch {
        // If JSON parsing fails, try to split as comma-separated string
        try {
          const vulnStr = String(rows[0].vulnerabilities || '');
          vulnerabilities = vulnStr ? vulnStr.split(',') : [];
        } catch {
          // Ultimate fallback - return empty array
          vulnerabilities = [];
        }
      }
      
      return scanSchema.parse({
        ...rows[0],
        userId: rows[0].user_id,
        createdAt: rows[0].created_at,
        completedAt: rows[0].completed_at,
        followRedirects: rows[0].follow_redirects === 1 ? true : Boolean(rows[0].follow_redirects),
        checkSubdomains: rows[0].check_subdomains === 1 ? true : Boolean(rows[0].check_subdomains),
        checkSSL: rows[0].check_ssl === 1 ? true : Boolean(rows[0].check_ssl),
        vulnerabilities: vulnerabilities,
        results: (() => {
          try {
            return rows[0].results ? JSON.parse(rows[0].results) : undefined;
          } catch {
            return undefined;
          }
        })()
      });
    }
    return undefined;
  }

  async getUserScans(userId: string): Promise<Scan[]> {
    const [rows] = await this.db.execute(
      'SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    ) as any;
    return rows.map((row: any) => {
      // Handle vulnerabilities parsing - might be JSON, comma-separated string, or other types
      let vulnerabilities;
      try {
        // First ensure we have a string, then try JSON parsing
        const vulnStr = row.vulnerabilities ? String(row.vulnerabilities) : '[]';
        vulnerabilities = JSON.parse(vulnStr);
      } catch {
        // If JSON parsing fails, try to split as comma-separated string
        try {
          const vulnStr = String(row.vulnerabilities || '');
          vulnerabilities = vulnStr ? vulnStr.split(',') : [];
        } catch {
          // Ultimate fallback - return empty array
          vulnerabilities = [];
        }
      }
      
      const parsedRow = scanSchema.parse({
        ...row,
        userId: row.user_id,
        createdAt: row.created_at,
        completedAt: row.completed_at,
        followRedirects: row.follow_redirects === 1 ? true : Boolean(row.follow_redirects),
        checkSubdomains: row.check_subdomains === 1 ? true : Boolean(row.check_subdomains),
        checkSSL: row.check_ssl === 1 ? true : Boolean(row.check_ssl),
        vulnerabilities: vulnerabilities,
        results: (() => {
          try {
            return row.results ? JSON.parse(row.results) : undefined;
          } catch {
            return undefined;
          }
        })()
      });
      return parsedRow;
    });
  }

  async updateScanProgress(id: string, progress: number): Promise<void> {
    const status = progress === 100 ? 'completed' : 'running';
    await this.db.execute(
      'UPDATE scans SET progress = ?, status = ? WHERE id = ?',
      [progress, status, id]
    );
  }

  async completeScan(id: string, score: number, results: any): Promise<void> {
    await this.db.execute(
      'UPDATE scans SET progress = 100, status = "completed", score = ?, results = ?, completed_at = NOW() WHERE id = ?',
      [score, JSON.stringify(results), id]
    );
  }

  async deleteScan(id: string): Promise<void> {
    await this.db.execute('DELETE FROM scans WHERE id = ?', [id]);
  }

  async createVulnerabilityFinding(findingData: Omit<VulnerabilityFinding, "id" | "createdAt">): Promise<VulnerabilityFinding> {
    const id = `finding_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    await this.db.execute(
      `INSERT INTO vulnerability_findings (id, scan_id, owasp_id, title, description, severity, status, recommendations, technical_details) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        findingData.scanId,
        findingData.owaspId,
        findingData.title,
        findingData.description,
        findingData.severity,
        findingData.status,
        JSON.stringify(findingData.recommendations || []),
        JSON.stringify(findingData.technicalDetails || {})
      ]
    );
    
    const [rows] = await this.db.execute('SELECT * FROM vulnerability_findings WHERE id = ?', [id]) as any[];
    const row = rows[0];

    // Parsing robuste des JSON avec gestion d'erreur
    let parsedRecommendations;
    let parsedTechnicalDetails;

    try {
      parsedRecommendations = JSON.parse(row.recommendations || '[]');
    } catch {
      parsedRecommendations = [];
    }

    try {
      parsedTechnicalDetails = JSON.parse(row.technical_details || '{}');
    } catch {
      parsedTechnicalDetails = {};
    }
    
    return vulnerabilityFindingSchema.parse({
      ...row,
      scanId: row.scan_id,
      owaspId: row.owasp_id,
      technicalDetails: parsedTechnicalDetails,
      createdAt: row.created_at,
      recommendations: parsedRecommendations
    });
  }

  async getScanFindings(scanId: string): Promise<VulnerabilityFinding[]> {
    const [rows] = await this.db.execute(
      'SELECT * FROM vulnerability_findings WHERE scan_id = ? ORDER BY severity DESC',
      [scanId]
    ) as any;
    return rows.map((row: any) => {
      // Parsing robuste des JSON avec gestion d'erreur
      let parsedRecommendations;
      let parsedTechnicalDetails;

      try {
        parsedRecommendations = JSON.parse(row.recommendations || '[]');
      } catch {
        parsedRecommendations = [];
      }

      try {
        parsedTechnicalDetails = JSON.parse(row.technical_details || '{}');
      } catch {
        parsedTechnicalDetails = {};
      }

      return vulnerabilityFindingSchema.parse({
        ...row,
        scanId: row.scan_id,
        owaspId: row.owasp_id,
        technicalDetails: parsedTechnicalDetails,
        createdAt: row.created_at,
        recommendations: parsedRecommendations
      });
    });
  }

  // Admin methods implementation
  async createAdminLog(log: Omit<AdminLog, "id" | "createdAt">): Promise<void> {
    await this.db.execute(`
      INSERT INTO admin_logs (admin_id, action, target_id, target_type, details, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      log.adminId,
      log.action,
      log.targetId || null,
      log.targetType || null,
      JSON.stringify(log.details || {}),
      log.ipAddress || null,
      log.userAgent || null
    ]);
  }

  async getAdminLogs(filters?: {
    adminId?: string;
    action?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<AdminLog[]> {
    let query = 'SELECT * FROM admin_logs WHERE 1=1';
    const params: any[] = [];

    if (filters?.adminId) {
      query += ' AND admin_id = ?';
      params.push(filters.adminId);
    }

    if (filters?.action) {
      query += ' AND action = ?';
      params.push(filters.action);
    }

    if (filters?.dateFrom) {
      query += ' AND created_at >= ?';
      params.push(filters.dateFrom);
    }

    if (filters?.dateTo) {
      query += ' AND created_at <= ?';
      params.push(filters.dateTo);
    }

    query += ' ORDER BY created_at DESC LIMIT 100';

    const [rows] = await this.db.execute(query, params) as any[];
    return rows.map((row: any) => {
      let details;
      try {
        details = row.details ? JSON.parse(row.details) : {};
      } catch {
        details = {};
      }

      return {
        id: row.id,
        adminId: row.admin_id,
        action: row.action,
        targetId: row.target_id,
        targetType: row.target_type,
        details,
        ipAddress: row.ip_address,
        userAgent: row.user_agent,
        createdAt: row.created_at
      };
    });
  }

  async recordSystemMetrics(metrics: Omit<SystemMetrics, "id" | "timestamp">): Promise<void> {
    await this.db.execute(`
      INSERT INTO system_metrics (
        cpu_usage, memory_usage, disk_usage, active_connections,
        total_scans_today, active_users, claude_api_calls, claude_api_costs,
        error_rate, response_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      metrics.cpuUsage || null,
      metrics.memoryUsage || null,
      metrics.diskUsage || null,
      metrics.activeConnections || null,
      metrics.totalScansToday || 0,
      metrics.activeUsers || 0,
      metrics.claudeApiCalls || 0,
      metrics.claudeApiCosts || 0,
      metrics.errorRate || 0,
      metrics.responseTime || null
    ]);
  }

  async getSystemMetrics(period?: '1h' | '24h' | '7d' | '30d'): Promise<SystemMetrics[]> {
    let timeFilter = '24 HOUR';
    if (period === '1h') timeFilter = '1 HOUR';
    else if (period === '7d') timeFilter = '7 DAY';
    else if (period === '30d') timeFilter = '30 DAY';

    const [rows] = await this.db.execute(`
      SELECT * FROM system_metrics
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ${timeFilter})
      ORDER BY timestamp DESC
      LIMIT 100
    `) as any[];

    return rows.map((row: any) => ({
      id: row.id,
      cpuUsage: row.cpu_usage,
      memoryUsage: row.memory_usage,
      diskUsage: row.disk_usage,
      activeConnections: row.active_connections,
      totalScansToday: row.total_scans_today,
      activeUsers: row.active_users,
      claudeApiCalls: row.claude_api_calls,
      claudeApiCosts: row.claude_api_costs,
      errorRate: row.error_rate,
      responseTime: row.response_time,
      timestamp: row.timestamp
    }));
  }

  async getConfig(category?: string): Promise<AdminConfig[]> {
    let query = 'SELECT * FROM admin_config';
    const params: any[] = [];

    if (category) {
      query += ' WHERE category = ?';
      params.push(category);
    }

    query += ' ORDER BY category, `key`';

    const [rows] = await this.db.execute(query, params) as any[];
    return rows.map((row: any) => ({
      id: row.id,
      key: row.key,
      value: row.value,
      type: row.type,
      category: row.category,
      description: row.description,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by
    }));
  }

  async updateConfig(key: string, value: string, adminId: string): Promise<void> {
    await this.db.execute(`
      UPDATE admin_config
      SET value = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP
      WHERE \`key\` = ?
    `, [value, adminId, key]);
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
    const [usersResult] = await this.db.execute(
      'SELECT COUNT(*) as count FROM users WHERE is_active = TRUE'
    ) as any[];

    const [scansResult] = await this.db.execute(
      'SELECT COUNT(*) as count FROM scans'
    ) as any[];

    const [scansTodayResult] = await this.db.execute(
      'SELECT COUNT(*) as count FROM scans WHERE DATE(created_at) = CURDATE()'
    ) as any[];

    const [activeUsersResult] = await this.db.execute(`
      SELECT COUNT(DISTINCT user_id) as count FROM scans
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
    `) as any[];

    // Get latest metrics for API calls and costs
    const [latestMetrics] = await this.db.execute(`
      SELECT claude_api_calls, claude_api_costs, error_rate
      FROM system_metrics
      ORDER BY timestamp DESC
      LIMIT 1
    `) as any[];

    return {
      totalUsers: usersResult[0]?.count || 0,
      totalScans: scansResult[0]?.count || 0,
      activeUsers: activeUsersResult[0]?.count || 0,
      scansToday: scansTodayResult[0]?.count || 0,
      claudeApiCalls: latestMetrics[0]?.claude_api_calls || 0,
      claudeApiCosts: latestMetrics[0]?.claude_api_costs || 0,
      errorRate: latestMetrics[0]?.error_rate || 0
    };
  }

  async updateUserRole(userId: string, role: string): Promise<User> {
    await this.db.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, userId]
    );

    const updatedUser = await this.getUser(userId);
    if (!updatedUser) {
      throw new Error('Failed to update user role');
    }
    return updatedUser;
  }

  async toggleUserStatus(userId: string): Promise<User> {
    await this.db.execute(
      'UPDATE users SET is_active = NOT is_active WHERE id = ?',
      [userId]
    );

    const updatedUser = await this.getUser(userId);
    if (!updatedUser) {
      throw new Error('Failed to toggle user status');
    }
    return updatedUser;
  }

  async getAllUsers(filters?: {
    search?: string;
    role?: string;
    isActive?: boolean;
  }): Promise<User[]> {
    let query = 'SELECT * FROM users WHERE 1=1';
    const params: any[] = [];

    if (filters?.search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR company LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (filters?.role) {
      query += ' AND role = ?';
      params.push(filters.role);
    }

    if (filters?.isActive !== undefined) {
      query += ' AND is_active = ?';
      params.push(filters.isActive);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await this.db.execute(query, params) as any[];
    return rows.map((row: any) => userSchema.parse(row));
  }

  async getUserStats(userId: string): Promise<{ scanCount: number; lastLogin?: Date }> {
    const [scanCountResult] = await this.db.execute(
      'SELECT COUNT(*) as count FROM scans WHERE user_id = ?',
      [userId]
    ) as any[];

    const [userResult] = await this.db.execute(
      'SELECT last_login FROM users WHERE id = ?',
      [userId]
    ) as any[];

    return {
      scanCount: scanCountResult[0]?.count || 0,
      lastLogin: userResult[0]?.last_login || undefined
    };
  }

  async cancelScan(scanId: string): Promise<void> {
    await this.db.execute(
      'UPDATE scans SET status = "failed", progress = 0 WHERE id = ?',
      [scanId]
    );
  }
}

export const storage = new MySqlStorage();