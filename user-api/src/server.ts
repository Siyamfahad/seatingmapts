import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { RateLimiter } from './middleware/rateLimiter';
import { Logger } from './middleware/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { UserRoutes } from './routes/userRoutes';
import { CacheRoutes } from './routes/cacheRoutes';
import { ApiResponse } from './types/user';

export class Server {
  private app: Application;
  private port: number;
  private rateLimiter: RateLimiter;
  private logger: Logger;
  private userRoutes: UserRoutes;
  private cacheRoutes: CacheRoutes;

  constructor(port: number = 3000) {
    this.app = express();
    this.port = port;
    this.rateLimiter = new RateLimiter({
      maxRequests: 10,
      windowMs: 60 * 1000,
      burstLimit: 5,
      burstWindowMs: 10 * 1000,
    });
    this.logger = new Logger();
    this.userRoutes = new UserRoutes();
    this.cacheRoutes = new CacheRoutes(this.userRoutes.getUserController());

    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    this.app.use(helmet());
    this.app.use(cors({
      origin: ['http://localhost:5173', 'http://localhost:3000'],
      credentials: true
    }));
    this.app.use(compression());
    this.app.use(express.json());
    this.app.use(this.logger.middleware.bind(this.logger));
    this.app.use(this.rateLimiter.middleware.bind(this.rateLimiter));
  }

  private initializeRoutes(): void {
    this.app.get('/health', (_req, res) => {
      const memoryUsage = process.memoryUsage();
      res.json({
        success: true,
        data: {
          status: 'healthy',
          uptime: process.uptime(),
          memory: {
            used: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
            total: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
          },
          timestamp: new Date().toISOString(),
        },
        message: 'Server is running normally',
      } as ApiResponse<any>);
    });

    this.app.get('/', (_req, res) => {
      res.json({
        success: true,
        data: {
          name: 'Event Seating API',
          version: '1.0.0',
          description: 'Integrated seating map API with user management and reservations',
          endpoints: {
            'GET /health': 'Health check',
            'GET /users/:id': 'Get user by ID',
            'POST /users': 'Create new user',
            'POST /reservations': 'Create seat reservation',
            'GET /reservations/:id': 'Get reservation details',
            'GET /reservations/user/:userId': 'Get user reservations',
            'DELETE /reservations/:id': 'Cancel reservation',
            'GET /reservations/seats/reserved': 'Get all reserved seats',
            'DELETE /cache': 'Clear cache',
            'GET /cache-status': 'Get cache statistics',
          },
          rateLimit: {
            maxRequests: 10,
            windowMs: '1 minute',
            burstLimit: 5,
            burstWindowMs: '10 seconds',
          },
        },
        message: 'Event Seating API is running',
      } as ApiResponse<any>);
    });

    this.app.use('/users', this.userRoutes.getRouter());
    this.app.use('/cache', this.cacheRoutes.getRouter());
    this.app.use('*', notFoundHandler);
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }

  public start(): void {
    this.app.listen(this.port, () => {
      console.log(`🚀 Event Seating API running on port ${this.port}`);
      console.log(`📊 Health check: http://localhost:${this.port}/health`);
      console.log(`📚 API docs: http://localhost:${this.port}/`);
      console.log(`🎫 Frontend integration ready!`);
    });

    process.on('SIGTERM', this.gracefulShutdown.bind(this));
    process.on('SIGINT', this.gracefulShutdown.bind(this));
  }

  private gracefulShutdown(): void {
    console.log('🛑 Received shutdown signal, closing server...');
    process.exit(0);
  }

  public getApp(): Application {
    return this.app;
  }
}

const server = new Server();
server.start();
