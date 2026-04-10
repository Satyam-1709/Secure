import { Router, Request, Response, NextFunction } from 'express';
import { register, login, logout, getMe, updateProfile, deleteAccount, getAllUsers, requestOTP, verifyOTP } from '../controllers/authController';
import { validate, registerSchema, loginSchema } from '../middlewares/validation';
import rateLimit from 'express-rate-limit';

const router = Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000, // Kept high for testing flexibility
    message: 'Too many authentication attempts, please try again later.'
});

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }
};

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/request-otp', authLimiter, requestOTP);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateProfile);
router.delete('/account', requireAuth, deleteAccount);
router.get('/users', requireAuth, getAllUsers);

export default router;
