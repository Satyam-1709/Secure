# IntrusionX - MERN Stack Authentication System

A modern, cyberpunk-themed MERN (MongoDB/Express/React/Node.js) stack application with secure authentication, session management, and beautiful UI.

> **Note**: This project uses SQLite instead of MongoDB while maintaining full MERN compatibility

## 🏗️ Project Structure

```
.
├── backend/                    # Express.js backend server
│   ├── src/
│   │   ├── server.ts          # Express app setup
│   │   ├── database.ts        # SQLite initialization
│   │   ├── controllers/        # Request handlers
│   │   │   └── authController.ts
│   │   ├── routes/            # API routes
│   │   │   └── authRoutes.ts
│   │   ├── middlewares/       # Custom middleware
│   │   │   └── validation.ts
│   │   └── types/             # TypeScript declarations
│   │       └── index.d.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── README.md
│
├── frontend/                   # Frontend - Cyberpunk UI
│   ├── public/
│   │   ├── index.html         # Homepage
│   │   ├── login.html
│   │   ├── register.html
│   │   ├── dashboard.html
│   │   ├── style.css
│   │   └── js/
│   │       ├── auth.js        # Auth logic
│   │       └── utils.js       # Utilities
│   └── README.md
│
├── API_DOCUMENTATION.md        # Complete API reference
├── README.md                   # This file
└── .gitignore
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- npm

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file:
```
PORT=3000
NODE_ENV=development
SESSION_SECRET=your_session_secret_key_here
```

Start backend:
```bash
npm run dev
```

### 2. Frontend Access

Open in browser: `http://localhost:3000`

Available pages:
- `/` or `/index.html` - Home
- `/login.html` - Login
- `/register.html` - Register
- `/dashboard.html` - User dashboard (protected)

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register` | Register new user |
| POST | `/api/login` | Login user |
| POST | `/api/logout` | Logout user |
| GET | `/api/me` | Get current user |
| PUT | `/api/profile` | Update profile |
| DELETE | `/api/account` | Delete account |
| GET | `/api/users` | List all users |
| GET | `/api/health` | Health check |

Full API documentation: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

## 🔐 Security Features

✅ **bcrypt** - Password hashing (cost factor: 12)  
✅ **Helmet.js** - Security headers  
✅ **Express-session** - Secure HTTP-only cookies  
✅ **Rate Limiting** - 1000 req/15min on auth endpoints  
✅ **Zod** - Input validation  
✅ **CORS Protection** - Strict Same-Site cookies  
✅ **Session Regeneration** - On login for protection against session fixation

## 📝 Scripts

### Backend

```bash
# Development with auto-reload
npm run dev

# Build TypeScript
npm run build

# Production
npm start
```

## 🎨 Features

### Frontend
- 🌌 Cyberpunk UI with neon colors
- 🎯 Responsive design
- ⚡ Real-time form validation
- 📳 Toast notifications
- 🎬 Smooth animations
- 📊 Dashboard with monitoring

### Backend
- 🔑 Secure authentication
- 📦 RESTful API
- 🗄️ SQLite database
- 📝 Input validation
- 🛡️ Rate limiting
- 📋 Comprehensive logging (Morgan)

## 🗄️ Database

SQLite database auto-initializes with:
- Users table with username, password hash, timestamps
- Session storage (optional with express-session)

## 🧪 Testing

Test the API in browser console:

```javascript
// Register
fetch('/api/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'test', password: 'Test123!' })
}).then(r => r.json()).then(console.log);

// Login
fetch('/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'test', password: 'Test123!' })
}).then(r => r.json()).then(console.log);

// Get current user
fetch('/api/me').then(r => r.json()).then(console.log);
```

## 📦 Dependencies

### Backend
- **express** - Web framework
- **bcrypt** - Password hashing
- **sqlite3** & **sqlite** - Database
- **helmet** - Security headers
- **express-session** - Sessions
- **express-rate-limit** - Rate limiting
- **zod** - Validation
- **morgan** - Logging
- **dotenv** - Environment variables

### Frontend (Vanilla)
- Pure HTML/CSS/JavaScript
- No build process required
- CDN-independent

## 🛠️ Development

### Adding New Routes

1. Create controller in `backend/src/controllers/`
2. Add route in `backend/src/routes/`
3. Mount in `backend/src/server.ts`

### Modifying Frontend

Edit files directly in `frontend/public/`:
- HTML pages
- CSS in `style.css`
- JavaScript in `js/` folder

## 🚨 Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Database Locked
Delete `backend/database.sqlite` and restart

### Session Fails to Save
Ensure `.env` has `SESSION_SECRET` set

## 📄 License

Project for educational and demonstration purposes.

## 📞 Support

For API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

Backend details: [backend/README.md](./backend/README.md)  
Frontend details: [frontend/README.md](./frontend/README.md)
