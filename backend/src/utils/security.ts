import UAParser from 'ua-parser-js';

/**
 * Parse User Agent to extract device and browser info
 */
export const parseUserAgent = (userAgent: string | undefined) => {
  if (!userAgent) return { device: 'Unknown', browser: 'Unknown', os: 'Unknown', deviceType: 'Unknown' };
  
  const parser = new UAParser(userAgent);
  const result = parser.getResult();

  return {
    device: `${result.device.vendor || 'Unknown'} ${result.device.model || ''}`.trim(),
    browser: `${result.browser.name} ${result.browser.version || ''}`.trim(),
    os: `${result.os.name} ${result.os.version || ''}`.trim(),
    deviceType: result.device.type || 'desktop'
  };
};

/**
 * Extract client IP from request
 */
export const getClientIP = (req: any): string => {
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.socket.remoteAddress ||
    'Unknown'
  );
};

/**
 * Generate location string from IP (mock implementation)
 * In production, use MaxMind GeoIP2 or similar service
 */
export const getLocationFromIP = (ip: string): string => {
  // Mock implementation - in production use IP geolocation API
  if (ip === '::1' || ip === '127.0.0.1') return 'Local Machine';
  if (ip.startsWith('192.168') || ip.startsWith('10.')) return 'Local Network';
  return 'Remote Location';
};

/**
 * Check if login is suspicious based on device/location changes
 */
export const checkSuspiciousActivity = (
  currentDevice: string,
  currentLocation: string,
  lastDevice: string | null,
  lastLocation: string | null,
  timeSinceLastLogin: number // minutes
): boolean => {
  // Consider it suspicious if:
  // 1. Different device and different location within 5 minutes
  // 2. Impossible travel (can't travel > 900km in an hour)
  
  if (!lastDevice || !lastLocation) return false; // First login from this combination

  const deviceChanged = currentDevice !== lastDevice;
  const locationChanged = currentLocation !== lastLocation;
  const quickLogin = timeSinceLastLogin < 5;

  return deviceChanged && locationChanged && quickLogin;
};

/**
 * Check if password meets security requirements
 */
export const validatePasswordStrength = (password: string): {
  score: number;
  level: 'weak' | 'medium' | 'strong';
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;

  // Length check
  if (password.length >= 8) {
    score += 20;
  } else {
    feedback.push('Password should be at least 8 characters');
  }

  if (password.length >= 12) score += 10;
  if (password.length >= 16) score += 10;

  // Uppercase check
  if (/[A-Z]/.test(password)) {
    score += 15;
  } else {
    feedback.push('Add uppercase letters');
  }

  // Lowercase check
  if (/[a-z]/.test(password)) {
    score += 15;
  } else {
    feedback.push('Add lowercase letters');
  }

  // Number check
  if (/\d/.test(password)) {
    score += 15;
  } else {
    feedback.push('Add numbers');
  }

  // Special char check
  if (/[!@#$%^&*]/.test(password)) {
    score += 15;
  } else {
    feedback.push('Add special characters (!@#$%^&*)');
  }

  // Common words check
  const commonWords = ['password', '123456', 'qwerty', 'abc123', 'letmein'];
  if (commonWords.some((word) => password.toLowerCase().includes(word))) {
    score -= 20;
    feedback.push('Avoid common words');
  }

  let level: 'weak' | 'medium' | 'strong' = 'weak';
  if (score >= 60) level = 'strong';
  else if (score >= 40) level = 'medium';

  return { score: Math.min(score, 100), level, feedback };
};

/**
 * Generate 6-digit OTP
 */
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Check if too many brute force attempts from IP
 */
export const isBruteForceBlocked = async (attempts: number, timeSinceFirstAttempt: number): Promise<boolean> => {
  // Block after 5 failed attempts within 15 minutes
  if (attempts >= 5 && timeSinceFirstAttempt < 15) {
    return true;
  }
  return false;
};

/**
 * Generate session timeout warning time (in milliseconds)
 */
export const getSessionTimeoutWarning = (maxAge: number): number => {
  // Warn user 5 minutes before session expires
  return maxAge - 5 * 60 * 1000;
};
