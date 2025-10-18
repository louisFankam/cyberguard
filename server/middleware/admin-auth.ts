import { Request, Response, NextFunction } from 'express';
import { adminService } from '../services/admin';

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const isAdmin = await adminService.isAdmin(userId);
    if (!isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    // Logger l'action admin
    await adminService.logAdminAction(
      userId,
      'admin_access',
      '',
      'system',
      {
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip || req.connection.remoteAddress
      }
    );

    next();
  } catch (error: any) {
    console.error('Admin auth error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function logAdminAction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.session.userId;
    if (userId) {
      await adminService.logAdminAction(
        userId,
        'api_access',
        '',
        'system',
        {
          method: req.method,
          url: req.originalUrl,
          userAgent: req.get('User-Agent'),
          ipAddress: req.ip || req.connection.remoteAddress
        }
      );
    }
    next();
  } catch (error: any) {
    console.error('Admin logging error:', error);
    next();
  }
}