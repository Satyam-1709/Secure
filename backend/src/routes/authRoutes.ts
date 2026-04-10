import { Router, Request, Response, NextFunction } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  deleteAccount,
  getAllUsers,
  requestOTP,
  verifyOTP,
  logoutFromAllDevices,
  getLoginHistory,
  getActiveSessions,
  revokeSession,
  getSuspiciousActivities,
  checkPasswordStrength,
} from '../controllers/authController';
import { validate, registerSchema, loginSchema } from '../middlewares/validation';
import {
  bruteForceProtection,
  sessionActivityMiddleware,
  validateSessionIntegrity,
  requireAuth,
  generalRateLimit,
  suspiciousActivityLogger,
  csrfProtection,
} from '../middlewares/security';
import rateLimit from 'express-rate-limit';

const router = Router();

// Strict rate limiting for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts, please try again later.',
  skipSuccessfulRequests: true,
});

// AUTHENTICATION ROUTES (No auth required)
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/request-otp', authLimiter, bruteForceProtection, requestOTP);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/check-password-strength', checkPasswordStrength);

// PROTECTED ROUTES (Auth required)
// Apply security middleware to all protected routes
router.use(requireAuth, sessionActivityMiddleware(10 * 60 * 1000), validateSessionIntegrity, csrfProtection, suspiciousActivityLogger);

// Session & Device Management
router.post('/logout', logout);
router.post('/logout-all-devices', logoutFromAllDevices);
router.get('/active-sessions', getActiveSessions);
router.post('/revoke-session', revokeSession);

// User Management
router.get('/me', getMe);
router.put('/profile', updateProfile);
router.delete('/account', deleteAccount);

// Security & Activity Monitoring
router.get('/login-history', getLoginHistory);
router.get('/suspicious-activities', getSuspiciousActivities);

// Admin endpoints
router.get('/users', generalRateLimit, getAllUsers);

export default router;
