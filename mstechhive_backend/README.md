# Backend API

A robust Node.js/Express backend architecture for full stack applications.

## Features

- ✅ Express.js RESTful API
- ✅ MongoDB with Mongoose
- ✅ JWT Authentication
- ✅ Password encryption with bcrypt
- ✅ Error handling middleware
- ✅ Security middleware (Helmet, CORS)
- ✅ Request logging (Morgan)
- ✅ Environment variable configuration
- ✅ Scalable folder structure

## Project Structure

```
backend/
├── config/
│   └── database.js          # Database connection
├── controllers/
│   └── authController.js    # Authentication logic
├── middleware/
│   ├── auth.js              # JWT authentication
│   ├── asyncHandler.js      # Async error wrapper
│   └── errorHandler.js      # Global error handler
├── models/
│   └── User.js              # User model
├── routes/
│   ├── auth.js              # Auth routes
│   └── index.js             # Route aggregator
├── utils/
│   └── logger.js            # Custom logger
├── .env.example             # Environment variables template
├── .gitignore               # Git ignore file
├── package.json             # Dependencies
└── server.js                # Main server file
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Configure environment variables:**
   Edit `.env` file with your configuration:
   - MongoDB connection string
   - JWT secret key
   - Port number
   - Frontend URL

4. **Seed admin user:**
   ```bash
   # Make sure MongoDB is running, then:
   npm run seed:admin
   ```
   This creates an admin user with:
   - Email: admin@mstechhive.com
   - Password: MSDEV0204
   - Role: admin

5. **Start the server:**
   ```bash
   # Development mode (with auto-reload)
   npm run dev

   # Production mode
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)
- `GET /api/auth/logout` - Logout user (Protected)

### Health Check
- `GET /api/health` - Server health check

## Environment Variables

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/mstechhive
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

## Authentication

Protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Adding New Features

1. **Create a new model** in `models/`
2. **Create a controller** in `controllers/`
3. **Create routes** in `routes/`
4. **Register routes** in `routes/index.js`

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Helmet.js for security headers
- CORS configuration
- Input validation ready (express-validator included)

