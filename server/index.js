import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { initializeDatabase, closeDatabase, db } from './db.js';
import problemsRouter from './routes/problems.js';
import submissionsRouter from './routes/submissions.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Trust proxy if running behind a reverse proxy (like nginx, cloudflare, etc.)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'production' ? 100 : 1000, // Limit each IP to 100 requests per windowMs in production
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Stricter rate limiting for submission endpoints
const submissionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: NODE_ENV === 'production' ? 10 : 50, // Limit submissions per minute
  message: {
    success: false,
    message: 'Too many submissions, please wait before submitting again.',
  }
});

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    // Store raw body for webhook verification if needed
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbStatus = await db.ping();
    const healthStatus = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: NODE_ENV,
      database: dbStatus ? 'connected' : 'disconnected',
      memory: process.memoryUsage(),
      version: process.env.npm_package_version || '1.0.0'
    };

    res.json(healthStatus);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      message: 'Service unavailable',
      database: 'disconnected'
    });
  }
});

// API Info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'CodeComp API',
    version: '1.0.0',
    description: 'Backend API for CodeComp - LeetCode-style coding platform',
    endpoints: {
      problems: '/api/problems',
      submissions: '/api/submissions',
      health: '/health',
      docs: '/api/docs (coming soon)'
    },
    environment: NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/problems', problemsRouter);
app.use('/api/submissions', submissionLimiter, submissionsRouter);

// Mock authentication endpoints (for demo purposes)
app.post('/api/auth/login', async (req, res) => {
  // This is a mock endpoint - in a real application you would validate credentials
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required'
    });
  }

  // Mock user data
  const mockUser = {
    id: 1,
    username: 'john_coder',
    email: 'john@example.com',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=john',
    role: 'user'
  };

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: mockUser,
      token: 'mock-jwt-token-here' // In real app, generate actual JWT
    }
  });
});

app.post('/api/auth/register', async (req, res) => {
  // This is a mock endpoint - in a real application you would hash the password and save to DB
  const { username, email, password, firstName, lastName } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Username, email, and password are required'
    });
  }

  // Mock registration success
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: {
        id: Date.now(), // Mock ID
        username,
        email,
        firstName,
        lastName,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`
      },
      token: 'mock-jwt-token-here'
    }
  });
});

app.get('/api/auth/me', (req, res) => {
  // Mock current user endpoint
  res.json({
    success: true,
    data: {
      id: 1,
      username: 'john_coder',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=john',
      role: 'user',
      totalSolved: 247,
      easySolved: 89,
      mediumSolved: 128,
      hardSolved: 30,
      ranking: 12847
    }
  });
});

// Mock statistics endpoint
app.get('/api/stats/global', async (req, res) => {
  try {
    // In a real application, these would be actual database queries
    const stats = {
      totalUsers: 45127,
      totalProblems: 1842,
      totalSubmissions: 892456,
      totalAccepted: 534892,
      overallAcceptanceRate: '59.9%',
      problemsByDifficulty: {
        easy: 634,
        medium: 891,
        hard: 317
      },
      activeUsersToday: 3421,
      submissionsToday: 12847
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching global stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    availableEndpoints: [
      'GET /api',
      'GET /api/problems',
      'GET /api/problems/:slug',
      'POST /api/submissions',
      'GET /api/submissions/:id',
      'GET /health'
    ]
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);

  // Handle specific error types
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body'
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body too large'
    });
  }

  // Default error response
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(NODE_ENV === 'development' && {
      error: error.message,
      stack: error.stack
    })
  });
});

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
  
  try {
    // Close database connections
    await closeDatabase();
    console.log('✅ Database connections closed');
    
    // Close server
    server.close((err) => {
      if (err) {
        console.error('❌ Error during server shutdown:', err);
        process.exit(1);
      }
      console.log('✅ Server closed');
      console.log('👋 Graceful shutdown completed');
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit the process, just log the error
});

// Start server
const startServer = async () => {
  try {
    // Initialize database connection
    const dbConnected = await initializeDatabase();
    if (!dbConnected) {
      console.error('❌ Failed to connect to database. Exiting...');
      process.exit(1);
    }

    // Start the HTTP server
    const server = app.listen(PORT, () => {
      console.log('🚀 CodeComp Server Started');
      console.log(`📡 Environment: ${NODE_ENV}`);
      console.log(`🌐 Server running on port ${PORT}`);
      console.log(`🔗 API available at http://localhost:${PORT}/api`);
      console.log(`💚 Health check at http://localhost:${PORT}/health`);
      
      if (NODE_ENV === 'development') {
        console.log(`🎯 Frontend should connect to http://localhost:${PORT}`);
        console.log('📝 Available endpoints:');
        console.log('  • GET  /api/problems - List all problems');
        console.log('  • GET  /api/problems/:slug - Get specific problem');
        console.log('  • POST /api/submissions - Submit solution');
        console.log('  • GET  /api/submissions/:id - Get submission result');
      }
    });

    // Keep reference to server for graceful shutdown
    global.server = server;
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Export app for testing
export default app;

// Start server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}