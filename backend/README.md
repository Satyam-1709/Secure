# Backend - Secure Auth Project

## Setup Instructions

### Install Dependencies
```bash
npm install
```

### Configuration
Create a `.env` file in the backend directory:
```
PORT=3000
NODE_ENV=development
SESSION_SECRET=your_session_secret_key_here
```

### Development
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Production
```bash
npm start
```

## API Endpoints

See [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) for complete documentation.

### Quick API Reference
- `POST /api/register` - Register new user
- `POST /api/login` - Login user
- `GET /api/me` - Get current user
- `PUT /api/profile` - Update profile
- `DELETE /api/account` - Delete account
- `GET /api/users` - Get all users
- `POST /api/logout` - Logout
- `GET /api/health` - Health check

## Project Structure
```
backend/
├── src/
│   ├── server.ts          - Express app setup
│   ├── database.ts        - SQLite database config
│   ├── controllers/
│   │   └── authController.ts    - Auth logic
│   ├── routes/
│   │   └── authRoutes.ts        - Auth routes
│   ├── middlewares/
│   │   └── validation.ts        - Input validation (Zod)
│   └── types/
│       └── index.d.ts           - TypeScript types
├── package.json
├── tsconfig.json
└── .env.example
```

## Database
- SQLite (`database.sqlite`)
- Located in backend root directory
- Auto-initialized on first run

## Security Features
✅ bcrypt password hashing (cost: 12)
✅ Helmet.js security headers
✅ Express session with secure cookies
✅ Rate limiting on auth endpoints
✅ Input validation with Zod
✅ Session regeneration on login
