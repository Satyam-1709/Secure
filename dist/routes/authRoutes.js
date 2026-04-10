"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const validation_1 = require("../middlewares/validation");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const router = (0, express_1.Router)();
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 1000, // Kept high for testing flexibility
    message: 'Too many authentication attempts, please try again later.'
});
const requireAuth = (req, res, next) => {
    if (req.session.userId) {
        next();
    }
    else {
        res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }
};
router.post('/register', authLimiter, (0, validation_1.validate)(validation_1.registerSchema), authController_1.register);
router.post('/login', authLimiter, (0, validation_1.validate)(validation_1.loginSchema), authController_1.login);
router.post('/logout', requireAuth, authController_1.logout);
router.get('/me', requireAuth, authController_1.getMe);
exports.default = router;
