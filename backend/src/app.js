import cookieParser from 'cookie-parser';
import express from 'express';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import {
  apiLimiter,
  buildCorsMiddleware,
  helmetMiddleware,
  hppMiddleware,
  noSqlSanitizer,
} from './middlewares/security.js';
import assistantRoutes from './routes/assistantRoutes.js';
import authRoutes from './routes/authRoutes.js';
import buyerRoutes from './routes/buyerRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import productRoutes from './routes/productRoutes.js';
import { UPLOADS_ROOT } from './utils/uploadSecurity.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers, strict CORS, and global rate limiting
  app.use(helmetMiddleware);
  app.use(buildCorsMiddleware());
  app.use('/api', apiLimiter);

  // Strict body size limits to mitigate payload DoS; preserve rawBody for payment webhooks
  app.use(
    express.json({
      limit: '50kb',
      verify(req, _res, buf) {
        if (req.originalUrl === '/api/orders/webhook/payment') {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(cookieParser());

  // NoSQL injection and HTTP parameter pollution guards
  app.use(noSqlSanitizer);
  app.use(hppMiddleware);

  // Serve validated local image uploads safely
  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      dotfiles: 'deny',
      index: false,
      setHeaders(res) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // Health & security readiness check
  app.get('/api/health', (_req, res) => {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.status(200).json({
      success: true,
      brand: 'Push Limit',
      service: 'buyer-api',
      database: dbStateMap[mongoose.connection.readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/buyer', buyerRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
