import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { getDb } from '../database';

// Generate 6-digit OTP
const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

export const requestOTP = async (req: Request, res: Response) => {
    const { username, password } = req.body;
    try {
        const db = await getDb();
        const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate OTP (valid for 5 minutes)
        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

        await db.run('UPDATE users SET otp = ?, otp_expiry = ? WHERE id = ?', [otp, otpExpiry.toISOString(), user.id]);

        // In production, send OTP via email/SMS. For now, return it (only in dev mode)
        res.json({ 
            message: 'OTP sent successfully',
            otp: process.env.NODE_ENV === 'production' ? undefined : otp // Remove in production
        });
    } catch (error) {
        console.error('OTP Request Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const verifyOTP = async (req: Request, res: Response) => {
    const { username, otp } = req.body;
    try {
        const db = await getDb();
        const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);

        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        // Check if OTP matches and hasn't expired
        if (!user.otp || user.otp !== otp) {
            return res.status(401).json({ error: 'Invalid OTP' });
        }

        const now = new Date();
        const otpExpiry = new Date(user.otp_expiry);
        if (now > otpExpiry) {
            return res.status(401).json({ error: 'OTP expired' });
        }

        // Clear OTP after successful verification
        await db.run('UPDATE users SET otp = NULL, otp_expiry = NULL WHERE id = ?', [user.id]);

        // Regenerate session
        req.session.regenerate((err) => {
            if (err) return res.status(500).json({ error: 'Could not regenerate session' });
            req.session.userId = user.id;
            req.session.username = user.username;
            req.session.save((saveErr) => {
                if (saveErr) return res.status(500).json({ error: 'Could not save session' });
                res.json({ message: 'OTP verified successfully!' });
            });
        });
    } catch (error) {
        console.error('OTP Verification Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const register = async (req: Request, res: Response) => {
    const { username, password } = req.body;
    try {
        const db = await getDb();
        const existingUser = await db.get('SELECT id FROM users WHERE username = ?', [username]);
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 12); // Increased cost factor to 12 for industrial security
        await db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword]);
        res.status(201).json({ message: 'User registered successfully!' });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const login = async (req: Request, res: Response) => {
    const { username, password } = req.body;
    try {
        const db = await getDb();
        const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Update last login
        await db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

        req.session.regenerate((err) => {
            if (err) return res.status(500).json({ error: 'Could not regenerate session' });
            req.session.userId = user.id;
            req.session.username = user.username;
            req.session.save((saveErr) => {
                if (saveErr) return res.status(500).json({ error: 'Could not save session' });
                res.json({ message: 'Logged in successfully!' });
            });
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const logout = (req: Request, res: Response) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Could not log out' });
        }
        res.clearCookie('sessionId');
        res.json({ message: 'Logged out successfully' });
    });
};

export const getMe = async (req: Request, res: Response) => {
    try {
        const db = await getDb();
        const user = await db.get('SELECT id, username, created_at, last_login FROM users WHERE id = ?', [req.session.userId]);
        
        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }
        
        res.json({ user });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateProfile = async (req: Request, res: Response) => {
    const { username } = req.body;
    try {
        const db = await getDb();
        
        // Check if new username already exists
        if (username) {
            const existingUser = await db.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, req.session.userId]);
            if (existingUser) {
                return res.status(400).json({ error: 'Username already taken' });
            }
            await db.run('UPDATE users SET username = ? WHERE id = ?', [username, req.session.userId]);
            req.session.username = username;
        }
        
        const user = await db.get('SELECT id, username, created_at, last_login FROM users WHERE id = ?', [req.session.userId]);
        res.json({ message: 'Profile updated successfully', user });
    } catch (error) {
        console.error('Update Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteAccount = async (req: Request, res: Response) => {
    try {
        const db = await getDb();
        await db.run('DELETE FROM users WHERE id = ?', [req.session.userId]);
        
        req.session.destroy((err) => {
            if (err) {
                return res.status(500).json({ error: 'Could not delete account' });
            }
            res.json({ message: 'Account deleted successfully' });
        });
    } catch (error) {
        console.error('Delete Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getAllUsers = async (req: Request, res: Response) => {
    try {
        const db = await getDb();
        const users = await db.all('SELECT id, username, created_at, last_login FROM users');
        res.json({ users, total: users.length });
    } catch (error) {
        console.error('Fetch Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
