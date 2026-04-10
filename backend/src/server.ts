import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import authRoutes from './routes/authRoutes';
import { getDb } from './database';

declare module 'express-session' {
  interface SessionData {
    userId: number;
    username: string;
    userAgent?: string;
    sessionIP?: string;
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// SECURITY LAYER 1: Helmet & Headers
// ============================================
// Comprehensive security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true }, // 1 year
  xssFilter: true,
  noSniff: true,
  referrerPolicy: { policy: 'no-referrer' },
}));

// Additional security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ============================================
// SECURITY LAYER 2: Logging & Monitoring
// ============================================
app.use(morgan('combined')); // Detailed logging

// ============================================
// SECURITY LAYER 3: Request Parsing
// ============================================
app.use(express.json({ limit: '10kb' })); // Limit payload size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ============================================
// SECURITY LAYER 4: Session Management
// ============================================
const isProduction = process.env.NODE_ENV === 'production';

app.use(session({
  secret: process.env.SESSION_SECRET || 'super_secret_enterprise_key_999',
  resave: false,
  saveUninitialized: false,
  name: 'sessionId',
  cookie: {
    httpOnly: true, // Prevent XSS access to cookies
    secure: isProduction, // HTTPS only in production
    sameSite: 'strict', // CSRF protection
    maxAge: 1000 * 60 * 60 * 2, // 2 hours
    signed: false,
  },
  proxy: isProduction, // Trust proxy in production
}));

// ============================================
// SECURITY LAYER 5: Static Files & Routing
// ============================================
// Serve frontend with cache-busting
app.use(express.static(path.join(__dirname, '../../frontend/public'), {
  maxAge: '1h',
  etag: false,
}));

// Static files from root public folder  
app.use(express.static(path.join(__dirname, '../../public'), {
  maxAge: '1h',
}));

// ============================================
// API ENDPOINTS
// ============================================
// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Backend API is running securely',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    security: 'Enhanced with 2FA, Session Tracking, Brute Force Protection',
  });
});

// Mount security routes
app.use('/api', authRoutes);

// ============================================
// ERROR HANDLING & FALLBACKS
// ============================================
// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found', path: req.path });
});

// Global Error Handler
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Error:', error);

  // Prevent stack traces in production
  const message = isProduction ? 'Internal server error' : error.message;

  res.status(error.status || 500).json({
    error: message,
    ...(process.env.NODE_ENV !== 'production' && { stack: error.stack }),
  });
});

// ============================================
// SERVER STARTUP
// ============================================
app.listen(PORT, async () => {
  try {
    // Initialize database
    await getDb();
    console.log('✓ Database initialized successfully');
    console.log(`✓ Enterprise Server running securely on http://localhost:${PORT}`);
    console.log('✓ IntrusionX Core Loaded - All security layers active');
    console.log('─'.repeat(60));
    console.log('SECURITY FEATURES ENABLED:');
    console.log('  ✓ Session Activity Tracking');
    console.log('  ✓ Login History Monitoring');
    console.log('  ✓ Suspicious Activity Detection');
    console.log('  ✓ Brute Force Protection');
    console.log('  ✓ Auto Session Timeout (10 mins)');
    console.log('  ✓ OTP-based 2FA');
    console.log('  ✓ Password Strength Validation');
    console.log('  ✓ Session Hijacking Prevention');
    console.log('  ✓ CSRF Protection');
    console.log('  ✓ XSS Protection');
    console.log('─'.repeat(60));
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});
