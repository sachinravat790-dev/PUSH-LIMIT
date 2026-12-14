import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  const app = createApp();

  try {
    await connectDB();
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
    console.warn('⚠️ Starting server in dev mode without active MongoDB connection.');
  }

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Push Limit API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  server.on('error', async (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `❌ Port ${env.PORT} is already in use. Stop the existing process or change PORT in .env.`
      );
    } else {
      console.error('❌ Server error:', err.message);
    }
    await disconnectDB();
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
