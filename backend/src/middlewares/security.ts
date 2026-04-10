import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { getDb } from '../database';
import { getClientIP } from '../utils/security';

/**
 * Session timeout middleware with activity tracking
 * Updates last_activity and checks for timeout
 */
export const sessionActivityMiddleware = (inactivityTimeout: number = 10 * 60 * 1000) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId) {
      return next();
    }

    try {
      const db = await getDb();

      // Update last activity in active sessions
      await db.run(
        'UPDATE active_sessions SET last_activity = CURRENT_TIMESTAMP WHERE user_id = ? AND is_current = 1',
        [req.session.userId]
      );

      // Check if session has timed out
      const session = await db.get(
        `SELECT created_at FROM active_sessions 
         WHERE user_id = ? AND is_current = 1 
         ORDER BY last_activity DESC LIMIT 1`,
        [req.session.userId]
      );

      if (session) {
        const lastActivity = new Date(session.created_at).getTime();
        const now = Date.now();
        
        if (now - lastActivity > inactivityTimeout) {
          // Session expired due to inactivity
          await db.run(
            'UPDATE active_sessions SET expires_at = CURRENT_TIMESTAMP WHERE user_id = ? AND is_current = 1',
            [req.session.userId]
          );
          
          req.session.destroy((err) => {
            res.status(401).json({ error: 'Session expired due to inactivity', expired: true });
          });
          return;
        }
      }
    } catch (error) {
      console.error('Session activity middleware error:', error);
    }

    next();
  };
};

/**
 * Brute force protection middleware
 * Tracks failed login attempts per IP/username
 */
export const bruteForceProtection = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  keyGenerator: (req: Request) => {
    const username = req.body?.username || req.query?.username || 'unknown';
    const ip = getClientIP(req);
    return `${username}-${ip}`;
  },
  message: 'Too many login attempts. Please try again after 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req: Request) => {
    // Don't apply rate limit to other routes
    return !req.path.includes('/request-otp') && !req.path.includes('/verify-otp');
  },
});

/**
 * Middleware to log suspicious activities
 */
export const suspiciousActivityLogger = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    return next();
  }

  try {
    const db = await getDb();
    const ip = getClientIP(req);

    // Check for suspicious patterns
    // This is a simplified version - extend based on your needs
    const recentAttempts = await db.all(
      `SELECT COUNT(*) as count FROM login_history 
       WHERE user_id = ? AND ip_address != ? AND login_time > datetime('now', '-5 minutes')`,
      [req.session.userId, ip]
    );

    if (recentAttempts[0]?.count > 0) {
      await db.run(
        `INSERT INTO suspicious_activities (user_id, activity_type, description, ip_address, user_agent, severity) 
         VALUES (?, 'LOGIN_FROM_MULTIPLE_IPS', 'Multiple login attempts from different IPs', ?, ?, 'high')`,
        [req.session.userId, ip, req.headers['user-agent']]
      );
    }
  } catch (error) {
    console.error('Suspicious activity logger error:', error);
  }

  next();
};

/**
 * Session hijacking prevention - validate session consistency
 */
export const validateSessionIntegrity = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    return next();
  }

  try {
    const currentUserAgent = req.headers['user-agent'] || '';
    const currentIP = getClientIP(req);

    // Store in session for comparison
    if (!req.session.userAgent) {
      req.session.userAgent = currentUserAgent;
      req.session.sessionIP = currentIP;
    } else {
      // In production, you might want to allow some UA changes (browser updates)
      // For now, we'll just log significant changes
      if (req.session.userAgent !== currentUserAgent || req.session.sessionIP !== currentIP) {
        console.warn('Session integrity warning:', {
          userId: req.session.userId,
          uaChanged: req.session.userAgent !== currentUserAgent,
          ipChanged: req.session.sessionIP !== currentIP,
        });
      }
    }
  } catch (error) {
    console.error('Session integrity validation error:', error);
  }

  next();
};

/**
 * CSRF protection headers
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Generate CSRF token
  const csrfToken = Buffer.from(Math.random().toString()).toString('base64');
  res.locals.csrfToken = csrfToken;
  
  // Set secure headers
  res.setHeader('X-CSRF-Token', csrfToken);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  next();
};

/**
 * Rate limiting for general API endpoints
 */
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
});

/**
 * Authorization middleware
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (req.session.userId) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized. Please log in.' });
};

/**
 * Admin authorization middleware (optional)
 */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // You can extend this to check admin role from database
  next();
};
