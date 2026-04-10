# IntrusionX Project - Setup Guide

## 📂 Organized File Structure

Your project is now organized with separate backend and frontend folders:

```
Mini Project/
├── backend/                    ← All Express.js server files
├── frontend/                   ← All HTML/CSS/JS files
├── API_DOCUMENTATION.md        ← Complete API reference
├── PROJECT_README.md           ← Full project documentation
└── .gitignore
```

## 🚀 Getting Started

### Start Backend Server

```bash
cd backend
npm install
npm run dev
```

The backend will run on `http://localhost:3000`

### Access Frontend

Open in browser: `http://localhost:3000`

The Express server automatically serves frontend files from the `frontend/public/` directory.

## 📖 Documentation

- **API Docs**: `API_DOCUMENTATION.md` - Complete endpoint reference
- **Project Docs**: `PROJECT_README.md` - Full project overview
- **Backend Docs**: `backend/README.md` - Backend setup & structure
- **Frontend Docs**: `frontend/README.md` - Frontend files & features

## 🔄 File Organization Summary

### Backend Folder
- `src/server.ts` - Main Express app
- `src/database.ts` - SQLite setup
- `src/controllers/authController.ts` - Auth logic
- `src/routes/authRoutes.ts` - API routes
- `src/middlewares/validation.ts` - Input validation
- `package.json` - Backend dependencies
- `tsconfig.json` - TypeScript config
- `.env.example` - Environment variables template

### Frontend Folder
- `public/index.html` - Home page
- `public/login.html` - Login page
- `public/register.html` - Register page
- `public/dashboard.html` - User dashboard
- `public/style.css` - Unified styling
- `public/js/auth.js` - Authentication logic
- `public/js/utils.js` - Utility functions

## 🧪 Test the APIs

In browser console (on any of the frontend pages):

```javascript
// Test register
fetch('/api/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'testuser', password: 'Test@123' })
}).then(r => r.json()).then(console.log);

// Test login
fetch('/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'testuser', password: 'Test@123' })
}).then(r => r.json()).then(console.log);

// Test get current user
fetch('/api/me').then(r => r.json()).then(console.log);
```

## ✨ What's Working

✅ Backend API - All 8 authentication endpoints  
✅ Frontend UI - Registration, login, dashboard  
✅ Session Management - Secure HTTP-only cookies  
✅ Database - Auto-initialized SQLite  
✅ Security - bcrypt, Helmet, rate limiting  
✅ Validation - Zod schema validation  

## 📝 Next Steps

1. ✅ Start backend: `cd backend && npm run dev`
2. ✅ Open `http://localhost:3000` in browser
3. ✅ Register new account on `/register.html`
4. ✅ Login on `/login.html`
5. ✅ View dashboard at `/dashboard.html`

## 🆘 Issues?

- **Port busy**: Kill process on 3000: `netstat -ano | findstr :3000`
- **Database locked**: Delete `.sqlite` files and restart
- **Dependencies**: Run `npm install` in backend folder

---

Your MERN stack application is ready! 🚀
