import { type User, type InsertUser, type Scan, type InsertScan, type VulnerabilityFinding, owaspVulnerabilities } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  validateUser(email: string, password: string): Promise<User | null>;
  
  // Scan methods
  createScan(scan: InsertScan & { userId: string }): Promise<Scan>;
  getScan(id: string): Promise<Scan | undefined>;
  getUserScans(userId: string): Promise<Scan[]>;
  updateScanProgress(id: string, progress: number): Promise<void>;
  completeScan(id: string, score: number, results: any): Promise<void>;
  
  // Vulnerability findings
  createVulnerabilityFinding(finding: Omit<VulnerabilityFinding, "id" | "createdAt">): Promise<VulnerabilityFinding>;
  getScanFindings(scanId: string): Promise<VulnerabilityFinding[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private scans: Map<string, Scan> = new Map();
  private vulnerabilityFindings: Map<string, VulnerabilityFinding> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = { 
      ...insertUser, 
      id, 
      password: hashedPassword,
      company: insertUser.company ?? null,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  async createScan(scanData: InsertScan & { userId: string }): Promise<Scan> {
    const id = randomUUID();
    const scan: Scan = {
      ...scanData,
      id,
      name: scanData.name ?? null,
      depth: scanData.depth ?? "standard",
      vulnerabilities: scanData.vulnerabilities ?? null,
      status: "pending",
      progress: 0,
      score: null,
      results: null,
      createdAt: new Date(),
      completedAt: null,
    };
    this.scans.set(id, scan);
    
    // Initialize vulnerability findings for this scan
    owaspVulnerabilities.forEach(vuln => {
      if (!scanData.vulnerabilities || scanData.vulnerabilities.includes(vuln.id)) {
        this.createVulnerabilityFinding({
          scanId: id,
          owaspId: vuln.id,
          title: vuln.name,
          description: vuln.description,
          severity: "medium",
          status: "pending",
          recommendations: [],
          technicalDetails: {},
        });
      }
    });
    
    return scan;
  }

  async getScan(id: string): Promise<Scan | undefined> {
    return this.scans.get(id);
  }

  async getUserScans(userId: string): Promise<Scan[]> {
    return Array.from(this.scans.values())
      .filter(scan => scan.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async updateScanProgress(id: string, progress: number): Promise<void> {
    const scan = this.scans.get(id);
    if (scan) {
      scan.progress = progress;
      scan.status = progress === 100 ? "completed" : "running";
      this.scans.set(id, scan);
    }
  }

  async completeScan(id: string, score: number, results: any): Promise<void> {
    const scan = this.scans.get(id);
    if (scan) {
      scan.status = "completed";
      scan.progress = 100;
      scan.score = score;
      scan.results = results;
      scan.completedAt = new Date();
      this.scans.set(id, scan);
    }
  }

  async createVulnerabilityFinding(findingData: Omit<VulnerabilityFinding, "id" | "createdAt">): Promise<VulnerabilityFinding> {
    const id = randomUUID();
    const finding: VulnerabilityFinding = {
      ...findingData,
      id,
      createdAt: new Date(),
    };
    this.vulnerabilityFindings.set(id, finding);
    return finding;
  }

  async getScanFindings(scanId: string): Promise<VulnerabilityFinding[]> {
    return Array.from(this.vulnerabilityFindings.values())
      .filter(finding => finding.scanId === scanId)
      .sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      });
  }
}

export const storage = new MemStorage();
