import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { getDb } from '../database';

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
