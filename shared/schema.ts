import { z } from "zod";

// Schémas Zod pour les tables MySQL
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  password: z.string(),
  name: z.string(),
  company: z.string().optional(),
  role: z.enum(["admin", "analyst", "premium", "basic"]).default("basic"),
  isActive: z.boolean().default(true),
  lastLogin: z.date().optional(),
  scanCount: z.number().default(0),
  created_at: z.date().optional(),
});

export const scanSchema = z.object({
  id: z.string(),
  userId: z.string(),
  url: z.string(),
  name: z.string().nullable().optional(),
  status: z.enum(["pending", "running", "completed", "failed"]),
  progress: z.number().nullable().optional(),
  score: z.number().nullable().optional(),
  depth: z.enum(["quick", "standard", "deep"]),
  vulnerabilities: z.array(z.string()).nullable().optional(),
  results: z.any().nullable().optional(),
  followRedirects: z.boolean().nullable().optional(),
  checkSubdomains: z.boolean().nullable().optional(),
  checkSSL: z.boolean().nullable().optional(),
  created_at: z.date().nullable().optional(),
  completed_at: z.date().nullable().optional(),
});

export const vulnerabilityFindingSchema = z.object({
  id: z.string(),
  scanId: z.string(),
  owaspId: z.string(),
  title: z.string(),
  description: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["pending", "in_progress", "passed", "failed"]),
  recommendations: z.array(z.any()).optional(),
  technicalDetails: z.record(z.any()).optional(),
  created_at: z.date().optional(),
});

// Zod schemas
export const insertUserSchema = z.object({
  email: z.string().email(),
  password: z.string()
    .min(12, "Password must be at least 12 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  name: z.string().min(1),
  company: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1),
  company: z.string().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string()
    .min(12, "Password must be at least 12 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});

export const insertScanSchema = z.object({
  url: z.string().url(),
  name: z.string().optional(),
  depth: z.enum(["quick", "standard", "deep"]).default("standard"),
  vulnerabilities: z.array(z.string()).default([]),
  followRedirects: z.boolean().default(true),
  checkSubdomains: z.boolean().default(false),
  checkSSL: z.boolean().default(true),
});

export const owaspVulnerabilities = [
  { id: "A01", name: "Contrôle d'Accès Corrompu", description: "Les restrictions sur ce que les utilisateurs authentifiés sont autorisés à faire ne sont souvent pas correctement appliquées." },
  { id: "A02", name: "Défailles Cryptographiques", description: "Les défaillances liées à la cryptographie entraînent souvent une exposition de données sensibles." },
  { id: "A03", name: "Injection", description: "L'application est vulnérable à l'injection lorsque les données fournies par l'utilisateur ne sont pas validées, filtrées ou assainies." },
  { id: "A04", name: "Conception Insecure", description: "Risques liés aux failles de conception et aux faiblesses architecturales." },
  { id: "A05", name: "Mauvaise Configuration de Sécurité", description: "La mauvaise configuration de sécurité résulte de configurations par défaut non sécurisées." },
  { id: "A06", name: "Composants Vulnérables et Obsolètes", description: "Les composants avec des vulnérabilités connues peuvent compromettre les défenses de l'application." },
  { id: "A07", name: "Défaillances d'Identification et d'Authentification", description: "Fonctions d'application liées à l'authentification et à la gestion des sessions." },
  { id: "A08", name: "Défaillances d'Intégrité des Logiciels et des Données", description: "Code et infrastructure qui ne protègent pas contre les violations d'intégrité." },
  { id: "A09", name: "Défaillances de Journalisation et de Surveillance Sécurité", description: "Journalisation et surveillance insuffisantes couplées à une intégration manquante ou inefficace." },
  { id: "A10", name: "Falsification de Requête Côté Serveur (SSRF)", description: "Les failles SSRF se produisent lorsqu'une application web récupère une ressource distante sans valider l'URL fournie par l'utilisateur." },
] as const;

// Schémas pour l'administration
export const adminLogSchema = z.object({
  id: z.string(),
  adminId: z.string(),
  action: z.enum(["user_login", "user_blocked", "scan_cancelled", "config_updated", "system_restart", "error_fixed"]),
  targetId: z.string().optional(),
  targetType: z.enum(["user", "scan", "system", "config"]).optional(),
  details: z.record(z.any()).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  createdAt: z.date(),
});

export const systemMetricsSchema = z.object({
  id: z.string(),
  cpuUsage: z.number(),
  memoryUsage: z.number(),
  diskUsage: z.number(),
  activeConnections: z.number(),
  totalScansToday: z.number(),
  activeUsers: z.number(),
  claudeApiCalls: z.number(),
  claudeApiCosts: z.number(),
  errorRate: z.number(),
  responseTime: z.number(),
  timestamp: z.date(),
});

export const adminConfigSchema = z.object({
  id: z.string(),
  key: z.string(),
  value: z.string(),
  type: z.enum(["string", "number", "boolean", "json"]),
  category: z.enum(["system", "security", "api", "email", "features"]),
  description: z.string().optional(),
  updatedAt: z.date(),
  updatedBy: z.string(),
});

// Types
export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginCredentials = z.infer<typeof loginSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;
export type Scan = z.infer<typeof scanSchema>;
export type InsertScan = z.infer<typeof insertScanSchema>;
export type VulnerabilityFinding = z.infer<typeof vulnerabilityFindingSchema>;
export type OwaspVulnerability = typeof owaspVulnerabilities[number];
export type AdminLog = z.infer<typeof adminLogSchema>;
export type SystemMetrics = z.infer<typeof systemMetricsSchema>;
export type AdminConfig = z.infer<typeof adminConfigSchema>;

// Rôles et permissions pour l'admin
export enum UserRole {
  ADMIN = 'admin',
  ANALYST = 'analyst',
  PREMIUM = 'premium'
}

export interface AdminPermissions {
  users: {
    read: boolean;
    create: boolean;
    update: boolean;
    delete: boolean;
    block: boolean;
  };
  scans: {
    read_all: boolean;
    manage_all: boolean;
    cancel: boolean;
    bulk_actions: boolean;
  };
  system: {
    config: boolean;
    maintenance: boolean;
    analytics: boolean;
    logs: boolean;
  };
}

// Schémas pour la monétisation
export const subscriptionPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number(),
  currency: z.enum(["USD", "EUR"]),
  billingCycle: z.enum(["monthly", "yearly"]),
  features: z.array(z.string()),
  maxScans: z.number(),
  maxApiCalls: z.number(),
  maxFileSize: z.number(), // in MB
  supportLevel: z.enum(["basic", "priority", "premium"]),
  isActive: z.boolean().default(true),
  sortOrder: z.number(),
  stripePriceId: z.string().optional(), // Pour l'intégration future
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const userSubscriptionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  planId: z.string(),
  status: z.enum(["active", "cancelled", "expired", "past_due"]),
  startDate: z.date(),
  endDate: z.date(),
  autoRenew: z.boolean().default(true),
  stripeSubscriptionId: z.string().optional(), // Pour l'intégration future
  stripeCustomerId: z.string().optional(), // Pour l'intégration future
  cancelledAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const subscriptionUsageSchema = z.object({
  id: z.string(),
  userId: z.string(),
  monthYear: z.string(), // Format: "2024-01"
  scansUsed: z.number().default(0),
  apiCallsUsed: z.number().default(0),
  storageUsed: z.number().default(0), // in MB
  lastUpdated: z.date(),
});

export const paymentSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subscriptionId: z.string(),
  amount: z.number(),
  currency: z.enum(["USD", "EUR"]),
  status: z.enum(["pending", "completed", "failed", "refunded", "cancelled"]),
  paymentMethod: z.enum(["card", "paypal", "bank_transfer"]),
  stripePaymentIntentId: z.string().optional(), // Pour l'intégration future
  failureReason: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const couponSchema = z.object({
  id: z.string(),
  code: z.string().toUpperCase(),
  description: z.string(),
  discountType: z.enum(["percentage", "fixed_amount"]),
  discountValue: z.number(),
  maxUses: z.number().optional(),
  usedCount: z.number().default(0),
  minPlanAmount: z.number().optional(),
  validFrom: z.date(),
  validUntil: z.date(),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Mettre à jour le user schema pour inclure les infos d'abonnement
export const userWithSubscriptionSchema = userSchema.extend({
  subscription: userSubscriptionSchema.optional(),
  usage: subscriptionUsageSchema.optional(),
});

// Types pour la monétisation
export type SubscriptionPlan = z.infer<typeof subscriptionPlanSchema>;
export type UserSubscription = z.infer<typeof userSubscriptionSchema>;
export type SubscriptionUsage = z.infer<typeof subscriptionUsageSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type Coupon = z.infer<typeof couponSchema>;
export type UserWithSubscription = z.infer<typeof userWithSubscriptionSchema>;

// Plans prédéfinis
export const DEFAULT_PLANS: Partial<SubscriptionPlan>[] = [
  {
    name: "Professional",
    description: "Ideal for professionals and growing teams",
    price: 29,
    currency: "USD",
    billingCycle: "monthly",
    features: [
      "50 security scans per month",
      "1,000 API calls per month",
      "Advanced vulnerability detection",
      "Priority email support",
      "30-day report retention",
      "Custom scan configurations",
      "API access"
    ],
    maxScans: 50,
    maxApiCalls: 1000,
    maxFileSize: 50,
    supportLevel: "priority",
    sortOrder: 1,
  },
  {
    name: "Enterprise",
    description: "Complete solution for large organizations",
    price: 99,
    currency: "USD",
    billingCycle: "monthly",
    features: [
      "Unlimited security scans",
      "5,000 API calls per month",
      "Enterprise-grade detection",
      "Dedicated support manager",
      "Unlimited report retention",
      "Advanced analytics",
      "Custom integrations",
      "SLA guarantee",
      "White-label options"
    ],
    maxScans: -1, // Unlimited
    maxApiCalls: 5000,
    maxFileSize: 500,
    supportLevel: "premium",
    sortOrder: 2,
  }
];