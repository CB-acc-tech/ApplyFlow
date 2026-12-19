import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    const connection = await connectDatabase(env.MONGODB_URI);
    console.log(
      `[ApplyFlow] Connected to MongoDB (db: ${connection.name}, host: ${connection.host}).`
    );

    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.log(
        `[ApplyFlow] Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
      );
    });

    const shutdown = async (signal) => {
      console.log(`[ApplyFlow] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[ApplyFlow] Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
