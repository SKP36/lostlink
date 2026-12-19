const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lostlink',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET || 'lostlink-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  matchThreshold: Number(process.env.MATCH_THRESHOLD) || 45,
  uploadDir: path.resolve(__dirname, '../../uploads'),
};

if (env.nodeEnv === 'production' && env.jwtSecret === 'lostlink-dev-secret-change-in-production') {
  throw new Error('JWT_SECRET must be set in production environment');
}

module.exports = env;
