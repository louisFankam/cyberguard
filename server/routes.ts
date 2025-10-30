import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, insertScanSchema, updateProfileSchema, changePasswordSchema, owaspVulnerabilities } from "@shared/schema";
import { claudeService } from "./services/claude";
import { pdfService } from "./services/pdf";
import { enhancedPdfService } from "./services/pdf-enhanced";
import { adminService } from "./services/admin";
import { requireAdmin, logAdminAction } from "./middleware/admin-auth";
import session from "express-session";
import FileStore from "session-file-store";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  const sessionStore = FileStore(session);

  app.use(session({
    secret: process.env.SESSION_SECRET || "cyberscan-secret-key",
    resave: false,
    saveUninitialized: false,
    store: new sessionStore({
      path: './sessions',
      ttl: 24 * 60 * 60 // 24 hours in seconds
    }),
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    }
  }));

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const user = await storage.createUser(userData);
      req.session.userId = user.id;

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        company: user.company,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        scanCount: 0
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const credentials = loginSchema.parse(req.body);
      const user = await storage.validateUser(credentials.email, credentials.password);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      req.session.userId = user.id;

      // Get user stats
      const stats = await storage.getUserStats(user.id);

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        company: user.company,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        scanCount: stats.scanCount
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Could not log out" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get user stats
      const stats = await storage.getUserStats(req.session.userId!);

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        company: user.company,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        scanCount: stats.scanCount
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // User profile management routes
  app.put("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const profileData = updateProfileSchema.parse(req.body);

      const updatedUser = await storage.updateUserProfile(req.session.userId!, profileData);

      res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        company: updatedUser.company
      });
    } catch (error: any) {
      console.error("Error updating profile:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/user/password", requireAuth, async (req, res) => {
    try {
      const passwordData = changePasswordSchema.parse(req.body);

      // First verify current password
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Validate current password
      const bcrypt = await import('bcrypt');
      const isCurrentPasswordValid = await bcrypt.compare(passwordData.currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      // Update password
      await storage.updateUserPassword(req.session.userId!, passwordData.newPassword);

      res.json({ message: "Password updated successfully" });
    } catch (error: any) {
      console.error("Error updating password:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/user", requireAuth, async (req, res) => {
    try {
      await storage.deleteUser(req.session.userId!);

      // Destroy session
      req.session.destroy((err) => {
        if (err) {
          console.error("Error destroying session:", err);
          return res.status(500).json({ message: "Could not delete account" });
        }
        res.json({ message: "Account deleted successfully" });
      });
    } catch (error: any) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // User settings routes
  app.get("/api/user/settings", requireAuth, async (req, res) => {
    try {
      const settings = await storage.getUserSettings(req.session.userId!);
      res.json(settings);
    } catch (error: any) {
      console.error("Error fetching user settings:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.put("/api/user/settings", requireAuth, async (req, res) => {
    try {
      const settings = req.body;
      const updatedSettings = await storage.updateUserSettings(req.session.userId!, settings);
      res.json(updatedSettings);
    } catch (error: any) {
      console.error("Error updating user settings:", error);
      res.status(400).json({ message: error.message });
    }
  });

  // Scan routes
  app.post("/api/scans", async (req, res) => {
    try {
      console.log("Request body:", req.body);
      const scanData = insertScanSchema.parse(req.body);
      console.log("Parsed scanData:", scanData);
      
      const scan = await storage.createScan({
        ...scanData,
        userId: req.session.userId || "demo-uuid", // ID utilisateur par défaut pour les tests
      });
      console.log("Created scan:", scan);

      res.json(scan);

      // Start scan simulation
      simulateScanProgress(scan.id);
    } catch (error: any) {
      console.error("Error creating scan:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/scans", requireAuth, async (req, res) => {
    try {
      const scans = await storage.getUserScans(req.session.userId!);
      res.json(scans);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/scans/:id", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ message: "Scan not found" });
      }
      // Temporarily bypass userId check for testing
      res.json(scan);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/scans/:id/findings", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ message: "Scan not found" });
      }
      // Temporarily bypass userId check for testing
      
      const findings = await storage.getScanFindings(req.params.id);
      res.json(findings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/scans/:id/cancel", requireAuth, async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan || scan.userId !== req.session.userId) {
        return res.status(404).json({ message: "Scan not found" });
      }

      if (scan.status === "completed" || scan.status === "failed") {
        return res.status(400).json({ message: "Cannot cancel completed scan" });
      }

      // Mark scan as failed/cancelled
      await storage.updateScanProgress(req.params.id, 100);
      await storage.completeScan(req.params.id, 0, {
        error: "Scan cancelled by user",
        scanUrl: scan.url,
        scanDuration: new Date().toISOString(),
        cancelled: true
      });

      res.json({ message: "Scan cancelled successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/scans/:id", requireAuth, async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan || scan.userId !== req.session.userId) {
        return res.status(404).json({ message: "Scan not found" });
      }

      // Delete scan and its findings
      await storage.deleteScan(req.params.id);

      res.json({ message: "Scan deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // OWASP vulnerabilities reference
  app.get("/api/owasp", (req, res) => {
    res.json(owaspVulnerabilities);
  });

  // Enhanced PDF report generation
  app.get("/api/scans/:id/pdf", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ message: "Scan not found" });
      }
      // Temporarily bypass userId check for testing

      if (scan.status !== "completed") {
        return res.status(400).json({ message: "Scan must be completed before generating PDF report" });
      }

      // Generate Enhanced Professional PDF
      const pdfBuffer = await pdfService.generateScanReport(req.params.id);

      // Set headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="rapport-audit-securite-${req.params.id}.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.length);

      res.send(pdfBuffer);
    } catch (error: any) {
      console.error("Error generating Enhanced PDF:", error);
      res.status(500).json({ message: error.message || "Failed to generate professional PDF report" });
    }
  });

  // Real scan progress using Claude API with retry logic
  async function simulateScanProgress(scanId: string) {
    const scan = await storage.getScan(scanId);
    if (!scan) return;

    const maxRetries = 3;
    let retryCount = 0;

    const attemptScan = async (): Promise<void> => {
      try {
        console.log(`Starting Claude API scan for ${scan.url} (attempt ${retryCount + 1}/${maxRetries})`);

        // Update scan status to running with progressive updates
        await storage.updateScanProgress(scanId, 5);

        // Simulate progressive scanning steps
        const steps = [
          { progress: 15, step: "Initialisation de l'analyse...", delay: 500 },
          { progress: 25, step: "Récupération des informations de la cible...", delay: 800 },
          { progress: 35, step: "Préparation des tests OWASP...", delay: 600 }
        ];

        for (const { progress, step, delay } of steps) {
          await new Promise(resolve => setTimeout(resolve, delay));
          await storage.updateScanProgress(scanId, progress);
        }

        // Call Claude API to analyze the website
        const claudeResults = await claudeService.scanWebsite(scan.url, scan.vulnerabilities || []);

        // Validate Claude response - validation stricte
        if (!Array.isArray(claudeResults)) {
          throw new Error("Réponse invalide de l'API Claude: les résultats ne sont pas un tableau");
        }

        if (claudeResults.length === 0) {
          throw new Error("Réponse invalide de l'API Claude: aucun résultat retourné");
        }

        // Validation individuelle des résultats
        const validResults = claudeResults.filter((result, index) => {
          if (!result.vulnerability_type) {
            console.warn(`⚠️ Résultat ${index} invalide: vulnerability_type manquant`);
            return false;
          }
          if (!result.status) {
            console.warn(`⚠️ Résultat ${index} invalide: status manquant`);
            return false;
          }
          return true;
        });

        if (validResults.length === 0) {
          throw new Error("Aucun résultat valide trouvé dans la réponse Claude");
        }

        if (validResults.length !== claudeResults.length) {
          console.warn(`⚠️ ${claudeResults.length - validResults.length} résultats invalides filtrés`);
        }

        console.log(`✅ Validation Claude: ${validResults.length}/${claudeResults.length} résultats valides`);

        // Update progress for analysis phase
        await storage.updateScanProgress(scanId, 70);

        // Create vulnerability findings based on validated Claude results
        const findings: any[] = [];

        for (let i = 0; i < validResults.length; i++) {
          const claudeResult = validResults[i];
          try {
            console.log(`🔍 Processing result ${i + 1}/${validResults.length}: ${claudeResult.vulnerability_type}`);

            // Validation de la structure (déjà validée mais double vérification)
            if (!claudeResult.vulnerability_type || !claudeResult.structured_data) {
              console.warn(`Invalid result structure, skipping:`, claudeResult);
              continue;
            }

            // Extract OWASP ID from vulnerability_type
            const owaspMatch = claudeResult.vulnerability_type.match(/(A\d{2})/);
            const owaspId = owaspMatch ? owaspMatch[1] : claudeResult.vulnerability_type;

            // Find corresponding OWASP vulnerability
            const owaspVuln = owaspVulnerabilities.find(v => v.id === owaspId);

            const finding = await storage.createVulnerabilityFinding({
              scanId,
              owaspId: owaspId,
              title: claudeResult.vulnerability_type,
              description: claudeResult.structured_data.description || "No description provided",
              severity: claudeResult.structured_data.severity ||
                        (claudeResult.status === "failed" ? "medium" : "low"),
              status: claudeResult.status || "failed",
              recommendations: claudeResult.structured_data.recommendations || [],
              technicalDetails: claudeResult.structured_data.technical_details || {
                confidence: claudeResult.structured_data.confidence || 0.5,
                evidence: claudeResult.structured_data.evidence || []
              }
            });

            findings.push(finding);
            console.log(`Created finding for ${owaspId}: ${claudeResult.status}`);

            // Update progress progressively during findings creation
            const progressIncrement = 25 / validResults.length; // 25% distributed across all findings
            const newProgress = 70 + Math.round((i + 1) * progressIncrement);
            await storage.updateScanProgress(scanId, Math.min(newProgress, 95));

          } catch (error) {
            console.error(`Error creating finding for ${claudeResult.vulnerability_type}:`, error);
            // Continue processing other findings even if one fails
          }
        }

        // Final progress update
        await storage.updateScanProgress(scanId, 100);

        // Calculate final score based on Claude results
        const failedFindings = findings.filter(f => f.status === "failed");
        const criticalCount = failedFindings.filter(f => f.severity === "critical").length;
        const highCount = failedFindings.filter(f => f.severity === "high").length;
        const mediumCount = failedFindings.filter(f => f.severity === "medium").length;

        // Calculate score with logarithmic penalty for critical vulnerabilities
        let score = 100;

        // Critical vulnerabilities have devastating impact (exponential penalty)
        if (criticalCount > 0) {
          score = Math.max(0, 20 / Math.pow(2, criticalCount - 1)); // 20, 10, 5, 2.5...
        }

        // High vulnerabilities reduce score moderately
        score -= highCount * 15;

        // Medium vulnerabilities reduce score slightly
        score -= mediumCount * 5;

        // Ensure score is between 0 and 100
        score = Math.max(0, Math.min(100, score));

        // Complete scan with real results
        await storage.completeScan(scanId, score, {
          totalVulnerabilities: failedFindings.length,
          criticalCount,
          highCount,
          mediumCount,
          findings: findings,
          scanUrl: scan.url,
          scanDuration: new Date().toISOString()
        });

        console.log(`Claude API scan completed for ${scan.url} with score: ${score}`);

      } catch (error: any) {
        const errorMessage = error.message || 'Erreur inconnue';
        console.error(`❌ Claude API scan failed for ${scan.url} (attempt ${retryCount + 1}/${maxRetries}):`, errorMessage);

        retryCount++;

        // Types d'erreurs retryables
        const retryableErrors = [
          'timeout',
          'ECONNRESET',
          'ETIMEDOUT',
          'rate limit',
          'temporarily unavailable',
          'too many requests'
        ];

        const isRetryable = retryableErrors.some(retryableError =>
          errorMessage.toLowerCase().includes(retryableError.toLowerCase())
        );

        if (retryCount < maxRetries && isRetryable) {
          // Wait before retry with exponential backoff
          const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.log(`⏳ Retry ${retryCount}/${maxRetries} in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return attemptScan();
        }

        // Marquer le scan comme échoué après toutes les tentatives ou pour les erreurs non retryables
        console.error(`💥 Scan failed permanently for ${scan.url} after ${retryCount} attempts`);

        await storage.updateScanProgress(scanId, 100);
        await storage.completeScan(scanId, 0, {
          error: `Échec du scan après ${retryCount} tentative(s): ${errorMessage}`,
          scanUrl: scan.url,
          scanDuration: new Date().toISOString(),
          retryAttempts: retryCount,
          errorType: isRetryable ? 'retryable_exhausted' : 'non_retryable',
          timestamp: new Date().toISOString()
        });

        console.log(`🚨 Scan ${scanId} marked as failed with error: ${errorMessage}`);
      }
    };

    await attemptScan();
  }

  // ===== ROUTES ADMIN =====
  // Toutes les routes admin commencent par /api/admin

  // Dashboard admin
  app.get("/api/admin/dashboard", requireAdmin, async (req, res) => {
    try {
      const globalStats = await adminService.getGlobalStats();
      const recentLogs = await adminService.getAdminLogs({ dateFrom: new Date(Date.now() - 24 * 60 * 60 * 1000) });
      const systemMetrics = await adminService.getSystemMetrics('24h');

      res.json({
        stats: globalStats,
        logs: recentLogs,
        metrics: systemMetrics
      });
    } catch (error: any) {
      console.error("Error getting admin dashboard:", error);
      res.status(500).json({ message: error.message || "Failed to get admin dashboard" });
    }
  });

  // Gestion des utilisateurs
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const { search, role, isActive } = req.query;
      const filters: any = {};

      if (search) filters.search = search as string;
      if (role) filters.role = role as string;
      if (isActive !== undefined) filters.isActive = isActive === 'true';

      const users = await adminService.getAllUsers(filters);
      res.json(users);
    } catch (error: any) {
      console.error("Error getting users:", error);
      res.status(500).json({ message: error.message || "Failed to get users" });
    }
  });

  app.put("/api/admin/users/:id/role", requireAdmin, async (req, res) => {
    try {
      const { role } = req.body;
      const userId = req.params.id;
      const adminId = req.session.userId!;

      if (!['admin', 'analyst', 'premium'].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      const updatedUser = await adminService.updateUserRole(userId, role, adminId);
      res.json(updatedUser);
    } catch (error: any) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: error.message || "Failed to update user role" });
    }
  });

  app.put("/api/admin/users/:id/toggle-status", requireAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const adminId = req.session.userId!;

      const updatedUser = await adminService.toggleUserStatus(userId, adminId);
      res.json(updatedUser);
    } catch (error: any) {
      console.error("Error toggling user status:", error);
      res.status(500).json({ message: error.message || "Failed to toggle user status" });
    }
  });

  app.get("/api/admin/users/:id/stats", requireAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const stats = await adminService.getUserStats(userId);
      res.json(stats);
    } catch (error: any) {
      console.error("Error getting user stats:", error);
      res.status(500).json({ message: error.message || "Failed to get user stats" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const adminId = req.session.userId!;

      await adminService.deleteUser(userId, adminId);
      res.json({ message: "User deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: error.message || "Failed to delete user" });
    }
  });

  // Gestion des scans
  app.get("/api/admin/scans", requireAdmin, async (req, res) => {
    try {
      const { userId, status, dateFrom, dateTo } = req.query;
      const filters: any = {};

      if (userId) filters.userId = userId as string;
      if (status) filters.status = status as string;
      if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
      if (dateTo) filters.dateTo = new Date(dateTo as string);

      const scans = await adminService.getAllScans(filters);
      res.json(scans);
    } catch (error: any) {
      console.error("Error getting scans:", error);
      res.status(500).json({ message: error.message || "Failed to get scans" });
    }
  });

  app.post("/api/admin/scans/:id/cancel", requireAdmin, async (req, res) => {
    try {
      const scanId = req.params.id;
      const adminId = req.session.userId!;

      await adminService.cancelScan(scanId, adminId);
      res.json({ message: "Scan cancelled successfully" });
    } catch (error: any) {
      console.error("Error cancelling scan:", error);
      res.status(500).json({ message: error.message || "Failed to cancel scan" });
    }
  });

  // Configuration système
  app.get("/api/admin/config", requireAdmin, async (req, res) => {
    try {
      const { category } = req.query;
      const config = await adminService.getConfig(category as string);
      res.json(config);
    } catch (error: any) {
      console.error("Error getting config:", error);
      res.status(500).json({ message: error.message || "Failed to get config" });
    }
  });

  app.put("/api/admin/config", requireAdmin, async (req, res) => {
    try {
      const { key, value } = req.body;
      const adminId = req.session.userId!;

      if (!key || value === undefined) {
        return res.status(400).json({ message: "Key and value are required" });
      }

      await adminService.updateConfig(key, String(value), adminId);
      res.json({ message: "Configuration updated successfully" });
    } catch (error: any) {
      console.error("Error updating config:", error);
      res.status(500).json({ message: error.message || "Failed to update config" });
    }
  });

  // Métriques système
  app.get("/api/admin/metrics", requireAdmin, async (req, res) => {
    try {
      const { period } = req.query;
      const metrics = await adminService.getSystemMetrics(period as '1h' | '24h' | '7d' | '30d');
      res.json(metrics);
    } catch (error: any) {
      console.error("Error getting metrics:", error);
      res.status(500).json({ message: error.message || "Failed to get metrics" });
    }
  });

  app.post("/api/admin/metrics", requireAdmin, async (req, res) => {
    try {
      const metricsData = req.body;
      await adminService.recordSystemMetrics(metricsData);
      res.json({ message: "Metrics recorded successfully" });
    } catch (error: any) {
      console.error("Error recording metrics:", error);
      res.status(500).json({ message: error.message || "Failed to record metrics" });
    }
  });

  // Logs admin
  app.get("/api/admin/logs", requireAdmin, async (req, res) => {
    try {
      const { adminId, action, dateFrom, dateTo } = req.query;
      const filters: any = {};

      if (adminId) filters.adminId = adminId as string;
      if (action) filters.action = action as string;
      if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
      if (dateTo) filters.dateTo = new Date(dateTo as string);

      const logs = await adminService.getAdminLogs(filters);
      res.json(logs);
    } catch (error: any) {
      console.error("Error getting admin logs:", error);
      res.status(500).json({ message: error.message || "Failed to get admin logs" });
    }
  });

  // Maintenance système
  app.post("/api/admin/cleanup", requireAdmin, async (req, res) => {
    try {
      const { metricsDays = 30, logsDays = 90 } = req.body;

      await adminService.cleanupOldMetrics(metricsDays);
      await adminService.cleanupOldLogs(logsDays);

      res.json({
        message: "Cleanup completed successfully",
        metricsDays,
        logsDays
      });
    } catch (error: any) {
      console.error("Error during cleanup:", error);
      res.status(500).json({ message: error.message || "Failed to perform cleanup" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
