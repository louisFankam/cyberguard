import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  company: text("company"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const scans = pgTable("scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  url: text("url").notNull(),
  name: text("name"),
  status: text("status", { enum: ["pending", "running", "completed", "failed"] }).notNull().default("pending"),
  progress: integer("progress").default(0),
  score: integer("score"),
  depth: text("depth", { enum: ["quick", "standard", "deep"] }).notNull().default("standard"),
  vulnerabilities: text("vulnerabilities").array(),
  results: jsonb("results"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const vulnerabilityFindings = pgTable("vulnerability_findings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scanId: varchar("scan_id").notNull().references(() => scans.id),
  owaspId: text("owasp_id").notNull(), // e.g., "A01", "A02"
  title: text("title").notNull(),
  description: text("description").notNull(),
  severity: text("severity", { enum: ["low", "medium", "high", "critical"] }).notNull(),
  status: text("status", { enum: ["pending", "in_progress", "passed", "failed"] }).notNull(),
  recommendations: jsonb("recommendations"),
  technicalDetails: jsonb("technical_details"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const insertScanSchema = createInsertSchema(scans).omit({
  id: true,
  userId: true,
  status: true,
  progress: true,
  score: true,
  results: true,
  createdAt: true,
  completedAt: true,
});

export const owaspVulnerabilities = [
  { id: "A01", name: "Broken Access Control", description: "Restrictions on what authenticated users are allowed to do are often not properly enforced." },
  { id: "A02", name: "Cryptographic Failures", description: "Failures related to cryptography which often leads to sensitive data exposure." },
  { id: "A03", name: "Injection", description: "Application is vulnerable to injection when user-supplied data is not validated, filtered, or sanitized." },
  { id: "A04", name: "Insecure Design", description: "Risks related to design flaws and architectural weaknesses." },
  { id: "A05", name: "Security Misconfiguration", description: "Security misconfiguration is a result of insecure default configurations." },
  { id: "A06", name: "Vulnerable and Outdated Components", description: "Components with known vulnerabilities may undermine application defenses." },
  { id: "A07", name: "Identification and Authentication Failures", description: "Application functions related to authentication and session management." },
  { id: "A08", name: "Software and Data Integrity Failures", description: "Code and infrastructure that does not protect against integrity violations." },
  { id: "A09", name: "Security Logging and Monitoring Failures", description: "Insufficient logging and monitoring coupled with missing or ineffective integration." },
  { id: "A10", name: "Server-Side Request Forgery", description: "SSRF flaws occur whenever a web application is fetching a remote resource without validating the user-supplied URL." },
] as const;

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginCredentials = z.infer<typeof loginSchema>;
export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;
export type VulnerabilityFinding = typeof vulnerabilityFindings.$inferSelect;
export type OwaspVulnerability = typeof owaspVulnerabilities[number];
