"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const express_session_1 = __importDefault(require("express-session"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
// 1. Industrial Logging
app.use((0, morgan_1.default)('dev'));
// 2. Strict Security Headers (CSP Re-enabled for external scripts)
app.use((0, helmet_1.default)({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"], // Block inline scripts!
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:"]
        }
    }
}));
// 3. Body Parsing
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// 4. Session Management
app.use((0, express_session_1.default)({
    secret: process.env.SESSION_SECRET || 'super_secret_enterprise_key_999',
    resave: false,
    saveUninitialized: false,
    name: 'sessionId',
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 1000 * 60 * 60 * 2 // 2 hours
    }
}));
// 5. Static Files (Frontend)
app.use(express_1.default.static(path_1.default.join(__dirname, '../public')));
// 6. Mount MVC Routes
app.use('/api', authRoutes_1.default);
// Start Server
app.listen(PORT, () => {
    console.log(`Enterprise Server running securely on http://localhost:${PORT}`);
});
console.log("IntrusionX Core Loaded.");
