const app = require('./src/app');
const env = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');
const User = require('./src/models/User');
const { seedDatabase } = require('./src/seed');

async function start() {
  try {
    const dbInfo = await connectDB();

    // Auto-seed fresh in-memory instance so demos start with realistic data
    if (dbInfo.mode === 'memory') {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        await seedDatabase({ reset: false, silent: false });
      }
    }

    const server = app.listen(env.port, () => {
      console.log(`[SERVER] LostLink API running on http://localhost:${env.port}`);
      console.log(`[SERVER] Environment: ${env.nodeEnv} | DB Mode: ${dbInfo.mode}`);
    });

    const shutdown = async () => {
      console.log('\n[SERVER] Shutting down gracefully...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SERVER] Failed to start:', err.message);
    process.exit(1);
  }
}

start();
