import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, insertScanSchema, owaspVulnerabilities } from "@shared/schema";
import session from "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET || "cyberscan-secret-key",
    resave: false,
    saveUninitialized: false,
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
        company: user.company 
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
      res.json({ 
        id: user.id, 
        email: user.email, 
        name: user.name,
        company: user.company 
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
      res.json({ 
        id: user.id, 
        email: user.email, 
        name: user.name,
        company: user.company 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Scan routes
  app.post("/api/scans", requireAuth, async (req, res) => {
    try {
      const scanData = insertScanSchema.parse(req.body);
      const scan = await storage.createScan({
        ...scanData,
        userId: req.session.userId!,
      });

      res.json(scan);

      // Start scan simulation
      simulateScanProgress(scan.id);
    } catch (error: any) {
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

  app.get("/api/scans/:id", requireAuth, async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan || scan.userId !== req.session.userId) {
        return res.status(404).json({ message: "Scan not found" });
      }
      res.json(scan);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/scans/:id/findings", requireAuth, async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan || scan.userId !== req.session.userId) {
        return res.status(404).json({ message: "Scan not found" });
      }
      
      const findings = await storage.getScanFindings(req.params.id);
      res.json(findings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // OWASP vulnerabilities reference
  app.get("/api/owasp", (req, res) => {
    res.json(owaspVulnerabilities);
  });

  // Simulate scan progress
  async function simulateScanProgress(scanId: string) {
    const scan = await storage.getScan(scanId);
    if (!scan) return;

    const steps = owaspVulnerabilities.length;
    const findings = await storage.getScanFindings(scanId);
    
    for (let i = 0; i < steps; i++) {
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000)); // 2-5 second delay per step
      
      const progress = Math.round(((i + 1) / steps) * 100);
      await storage.updateScanProgress(scanId, progress);
      
      // Simulate finding results
      const finding = findings[i];
      if (finding) {
        const randomOutcome = Math.random();
        let status: "passed" | "failed" = "passed";
        let severity: "low" | "medium" | "high" | "critical" = "low";
        
        if (randomOutcome < 0.1) { // 10% chance of critical
          status = "failed";
          severity = "critical";
        } else if (randomOutcome < 0.2) { // 10% chance of high
          status = "failed";
          severity = "high";
        } else if (randomOutcome < 0.4) { // 20% chance of medium
          status = "failed";
          severity = "medium";
        }
        
        finding.status = status;
        finding.severity = severity;
        
        if (status === "failed") {
          finding.recommendations = [
            "Review and update security configurations",
            "Implement proper input validation",
            "Update to latest security patches"
          ];
          finding.technicalDetails = {
            affectedEndpoints: [`/${Math.random().toString(36).substring(7)}`],
            riskLevel: severity,
          };
        }
      }
    }

    // Calculate final score
    const failedFindings = findings.filter(f => f.status === "failed");
    const criticalCount = failedFindings.filter(f => f.severity === "critical").length;
    const highCount = failedFindings.filter(f => f.severity === "high").length;
    const mediumCount = failedFindings.filter(f => f.severity === "medium").length;
    
    const score = Math.max(0, 100 - (criticalCount * 30) - (highCount * 20) - (mediumCount * 10));
    
    await storage.completeScan(scanId, score, {
      totalVulnerabilities: failedFindings.length,
      criticalCount,
      highCount,
      mediumCount,
      findings: findings,
    });
  }

  const httpServer = createServer(app);
  return httpServer;
}
