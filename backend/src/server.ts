import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import authRoutes from './routes/authRoutes';

declare module 'express-session' {
  interface SessionData {
    userId: number;
    username: string;
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Industrial Logging
app.use(morgan('dev'));

// 2. Strict Security Headers (CSP Re-enabled for external scripts)
app.use(helmet({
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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 4. Session Management
app.use(session({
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
app.use(express.static(path.join(__dirname, '../../frontend/public')));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'Backend API is running', timestamp: new Date().toISOString() });
});

// 6. Mount MVC Routes
app.use('/api', authRoutes);

// Start Server
app.listen(PORT, () => {
    console.log(`Enterprise Server running securely on http://localhost:${PORT}`);
});

console.log("IntrusionX Core Loaded.");
