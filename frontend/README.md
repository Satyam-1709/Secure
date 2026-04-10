# Frontend - IntrusionX UI

## Overview
Cyberpunk-themed authentication and dashboard UI for the MERN stack application.

## Files

- `index.html` - Homepage/landing page
- `login.html` - User login page
- `register.html` - User registration page
- `dashboard.html` - Protected user dashboard
- `style.css` - Unified styling for all pages
- `js/auth.js` - Authentication logic and handlers
- `js/utils.js` - Utility functions

## Features

✨ **Cyberpunk UI Design**
- Neon color scheme (green, blue, red)
- Glassmorphism effects
- Grid background animation
- Radar sweep animation

🔐 **Authentication Pages**
- Registration with password strength meter
- 2FA OTP simulation
- Secure login form
- Session management

📊 **Dashboard**
- User profile display
- Session status monitoring
- Threat level indicator
- Live behavior tracking
- Attack simulation demo

## API Integration

All pages communicate with the backend via `/api` endpoints:
- `POST /api/register` - User registration
- `POST /api/login` - User login
- `GET /api/me` - Fetch current user
- `POST /api/logout` - User logout
- `PUT /api/profile` - Update profile
- `GET /api/users` - Get all users
- `DELETE /api/account` - Delete account

## Support

For backend API documentation, see [API_DOCUMENTATION.md](../../API_DOCUMENTATION.md)
