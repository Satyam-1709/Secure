import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { getDb } from '../database';
import {
  generateOTP,
  getClientIP,
  parseUserAgent,
  getLocationFromIP,
  checkSuspiciousActivity,
  validatePasswordStrength,
  isBruteForceBlocked,
} from '../utils/security';

/**
 * REQUEST OTP - Generate and send OTP for login
 */
export const requestOTP = async (req: Request, res: Response) => {
  const { username, password } = req.body;
  const clientIP = getClientIP(req);
  const userAgent = req.headers['user-agent'] || '';

  try {
    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);

    if (!user) {
      // Log failed attempt for brute force tracking
      await db.run(
        'INSERT INTO brute_force_attempts (username, ip_address, user_agent) VALUES (?, ?, ?)',
        [username, clientIP, userAgent]
      );

      // Check if brute force blocked
      const attempts = await db.all(
        `SELECT COUNT(*) as count FROM brute_force_attempts 
         WHERE username = ? AND ip_address = ? AND attempt_time > datetime('now', '-15 minutes')`,
        [username, clientIP]
      );

      if (attempts[0]?.count >= 5) {
        await db.run(
          `INSERT INTO suspicious_activities (activity_type, description, ip_address, severity) 
           VALUES ('BRUTE_FORCE_ATTEMPT', 'Multiple failed login attempts', ?, 'critical')`,
          [clientIP]
        );

        return res.status(429).json({
          error: 'Too many failed attempts. Please try again later.',
          locked: true,
          retryAfter: 15 * 60,
        });
      }

      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if account is locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({
        error: 'Account locked. Please try again later.',
        lockedUntil: user.locked_until,
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      // Increment failed attempts
      const newAttempts = (user.failed_login_attempts || 0) + 1;
      
      // Lock account after 5 failed attempts for 30 minutes
      let lockedUntil = null;
      if (newAttempts >= 5) {
        lockedUntil = new Date(Date.now() + 30 * 60 * 1000);
        
        // Log suspicious activity
        await db.run(
          `INSERT INTO suspicious_activities (user_id, activity_type, description, ip_address, severity) 
           VALUES (?, 'MULTIPLE_FAILED_LOGINS', 'Account locked due to failed attempts', ?, 'high')`,
          [user.id, clientIP]
        );
      }

      await db.run(
        'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
        [newAttempts, lockedUntil, user.id]
      );

      // Log brute force attempt
      await db.run(
        'INSERT INTO brute_force_attempts (username, ip_address, user_agent) VALUES (?, ?, ?)',
        [username, clientIP, userAgent]
      );

      return res.status(401).json({
        error: 'Invalid credentials',
        attemptsRemaining: Math.max(0, 5 - newAttempts),
      });
    }

    // Successful credential verification
    // Reset failed attempts
    await db.run('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?', [user.id]);

    // Check for suspicious login
    const lastLogin = await db.get(
      `SELECT device_info, location, login_time FROM login_history 
       WHERE user_id = ? ORDER BY login_time DESC LIMIT 1`,
      [user.id]
    );

    const { device, browser, os, deviceType } = parseUserAgent(userAgent);
    const currentDevice = `${device} - ${browser} (${os})`;
    const currentLocation = getLocationFromIP(clientIP);

    let isSuspicious = false;
    if (lastLogin) {
      const timeSinceLastLogin = (Date.now() - new Date(lastLogin.login_time).getTime()) / (1000 * 60);
      isSuspicious = checkSuspiciousActivity(
        currentDevice,
        currentLocation,
        lastLogin.device_info,
        lastLogin.location,
        timeSinceLastLogin
      );

      if (isSuspicious) {
        await db.run(
          `INSERT INTO suspicious_activities (user_id, activity_type, description, ip_address, severity) 
           VALUES (?, 'SUSPICIOUS_LOGIN', 'New device/location login detected', ?, 'medium')`,
          [user.id, clientIP]
        );
      }
    }

    // Generate OTP (valid for 5 minutes)
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    await db.run('UPDATE users SET otp = ?, otp_expiry = ? WHERE id = ?', [otp, otpExpiry.toISOString(), user.id]);

    // Create a preliminary login history record
    const loginHistoryId = await db.run(
      `INSERT INTO login_history (user_id, ip_address, user_agent, device_info, location, is_suspicious) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, clientIP, userAgent, currentDevice, currentLocation, isSuspicious ? 1 : 0]
    );

    res.json({
      message: 'OTP sent successfully',
      otp: process.env.NODE_ENV === 'production' ? undefined : otp, // Show in dev mode only
      requiresVerification: true,
      suspicious: isSuspicious,
      device: currentDevice,
      location: currentLocation,
    });
  } catch (error) {
    console.error('OTP Request Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * VERIFY OTP - Verify OTP and create session
 */
export const verifyOTP = async (req: Request, res: Response) => {
  const { username, otp } = req.body;
  const clientIP = getClientIP(req);
  const userAgent = req.headers['user-agent'] || '';

  try {
    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);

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

    // Clear OTP
    await db.run('UPDATE users SET otp = NULL, otp_expiry = NULL WHERE id = ?', [user.id]);

    // Update last login
    await db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

    // Regenerate session and store device info
    req.session.regenerate(async (err) => {
      if (err) return res.status(500).json({ error: 'Session regeneration failed' });

      req.session.userId = user.id;
      req.session.username = user.username;

      const { device, browser, os, deviceType } = parseUserAgent(userAgent);
      const deviceName = `${device} - ${browser} (${os})`;

      // Create active session record
      try {
        const sessionExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours

        await db.run(
          `INSERT INTO active_sessions 
           (user_id, session_id, ip_address, user_agent, device_name, device_type, browser, os, created_at, expires_at, is_current) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, 1)`,
          [user.id, req.sessionID, clientIP, userAgent, deviceName, deviceType, browser, os, sessionExpiry.toISOString()]
        );

        // Update login history with session info
        await db.run(
          'UPDATE login_history SET user_id = ? WHERE user_id IS NULL AND ip_address = ? ORDER BY login_time DESC LIMIT 1',
          [user.id, clientIP]
        );
      } catch (dbError) {
        console.error('Error creating active session:', dbError);
      }

      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ error: 'Session save failed' });
        res.json({
          message: 'OTP verified successfully!',
          userId: user.id,
          username: user.username,
        });
      });
    });
  } catch (error) {
    console.error('OTP Verification Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * LOGIN - Direct login (kept for compatibility)
 */
export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  try {
    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);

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

/**
 * LOGOUT - Logout user and end session
 */
export const logout = async (req: Request, res: Response) => {
  try {
    const db = await getDb();

    // End active session in database
    if (req.session.userId) {
      await db.run(
        'UPDATE active_sessions SET expires_at = CURRENT_TIMESTAMP, is_current = 0 WHERE user_id = ? AND session_id = ?',
        [req.session.userId, req.sessionID]
      );

      // Update login history
      await db.run(
        'UPDATE login_history SET logged_out_at = CURRENT_TIMESTAMP WHERE user_id = ? ORDER BY login_time DESC LIMIT 1',
        [req.session.userId]
      );
    }

    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Could not log out' });
      }
      res.clearCookie('sessionId');
      res.json({ message: 'Logged out successfully' });
    });
  } catch (error) {
    console.error('Logout Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * LOGOUT FROM ALL DEVICES - End all active sessions
 */
export const logoutFromAllDevices = async (req: Request, res: Response) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const db = await getDb();

    // End all active sessions for this user
    await db.run(
      'UPDATE active_sessions SET expires_at = CURRENT_TIMESTAMP, is_current = 0 WHERE user_id = ?',
      [userId]
    );

    // Destroy current session
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Could not logout from all devices' });
      }
      res.clearCookie('sessionId');
      res.json({ message: 'Logged out from all devices successfully' });
    });
  } catch (error) {
    console.error('Logout All Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * REGISTER - Register new user
 */
export const register = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  try {
    // Validate password strength
    const strengthCheck = validatePasswordStrength(password);
    if (strengthCheck.level === 'weak') {
      return res.status(400).json({
        error: 'Password too weak',
        feedback: strengthCheck.feedback,
      });
    }

    const db = await getDb();
    const existingUser = await db.get('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await db.run('INSERT INTO users (username, password, is_active) VALUES (?, ?, 1)', [username, hashedPassword]);

    res.status(201).json({ message: 'User registered successfully!' });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET CURRENT USER - Get user profile
 */
export const getMe = async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const user = await db.get(
      'SELECT id, username, created_at, last_login, failed_login_attempts, locked_until FROM users WHERE id = ?',
      [req.session.userId]
    );

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET LOGIN HISTORY - Retrieve user's login history
 */
export const getLoginHistory = async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const loginHistory = await db.all(
      `SELECT id, ip_address, device_info, location, login_time, logged_out_at, is_suspicious 
       FROM login_history 
       WHERE user_id = ? 
       ORDER BY login_time DESC 
       LIMIT 50`,
      [req.session.userId]
    );

    res.json({ loginHistory });
  } catch (error) {
    console.error('Login History Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET ACTIVE SESSIONS - Retrieve all active sessions for user
 */
export const getActiveSessions = async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const sessions = await db.all(
      `SELECT id, session_id, ip_address, device_name, device_type, browser, os, 
              created_at, last_activity, expires_at, is_current 
       FROM active_sessions 
       WHERE user_id = ? AND is_current = 1
       ORDER BY created_at DESC`,
      [req.session.userId]
    );

    res.json({ sessions });
  } catch (error) {
    console.error('Active Sessions Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * REVOKE SESSION - End specific session
 */
export const revokeSession = async (req: Request, res: Response) => {
  const { sessionId } = req.body;

  try {
    const db = await getDb();

    // Verify the session belongs to current user
    const session = await db.get(
      'SELECT user_id FROM active_sessions WHERE id = ? AND user_id = ?',
      [sessionId, req.session.userId]
    );

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // End the session
    await db.run('UPDATE active_sessions SET expires_at = CURRENT_TIMESTAMP, is_current = 0 WHERE id = ?', [sessionId]);

    res.json({ message: 'Session revoked successfully' });
  } catch (error) {
    console.error('Revoke Session Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET SUSPICIOUS ACTIVITIES - Retrieve security alerts
 */
export const getSuspiciousActivities = async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const activities = await db.all(
      `SELECT id, activity_type, description, ip_address, severity, created_at, reviewed 
       FROM suspicious_activities 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT 30`,
      [req.session.userId]
    );

    res.json({ activities });
  } catch (error) {
    console.error('Suspicious Activities Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * UPDATE PROFILE - Update user profile
 */
export const updateProfile = async (req: Request, res: Response) => {
  const { username } = req.body;

  try {
    const db = await getDb();

    if (username) {
      const existingUser = await db.get(
        'SELECT id FROM users WHERE username = ? AND id != ?',
        [username, req.session.userId]
      );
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

/**
 * DELETE ACCOUNT - Delete user account
 */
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

/**
 * GET ALL USERS - Admin endpoint to view all users
 */
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const users = await db.all('SELECT id, username, created_at, last_login FROM users WHERE is_active = 1');
    res.json({ users, total: users.length });
  } catch (error) {
    console.error('Fetch Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * CHECK PASSWORD STRENGTH - Validate password strength
 */
export const checkPasswordStrength = (req: Request, res: Response) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const result = validatePasswordStrength(password);
  res.json(result);
};
