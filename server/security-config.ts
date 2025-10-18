import session from "express-session";
import { Request } from "express";
import memorystore from "memorystore";

const MemoryStore = memorystore(session);

// Configuration sécurisée pour les sessions
export const secureSessionConfig = session({
  secret: process.env.SESSION_SECRET || 'cyberguard-secret-key-change-in-production-2024',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 60 * 60 * 1000,
  }),
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 60 * 1000,
  },
});

// Middleware de rate limiting
export const createRateLimit = (windowMs: number, max: number) => {
  const attempts = new Map();
  
  return (req: Request, res: any, next: any) => {
    const key = req.ip + req.path;
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Nettoie les anciennes tentatives
    if (attempts.has(key)) {
      attempts.set(key, attempts.get(key).filter((time: number) => time > windowStart));
    } else {
      attempts.set(key, []);
    }
    
    const userAttempts = attempts.get(key);
    
    if (userAttempts.length >= max) {
      return res.status(429).json({ 
        message: "Too many attempts, please try again later" 
      });
    }
    
    userAttempts.push(now);
    next();
  };
};

// Rate limiting pour l'authentification
export const authRateLimit = createRateLimit(15 * 60 * 1000, 5); // 5 tentatives / 15min