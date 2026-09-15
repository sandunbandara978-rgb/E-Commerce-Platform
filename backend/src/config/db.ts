import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce?replicaSet=rs0';

export async function connectDB(): Promise<void> {
  try {
    mongoose.set('strictQuery', true);

    await mongoose.connect(MONGODB_URI, {
      // These settings are important for replica set / transaction support
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    const conn = mongoose.connection;

    conn.on('connected', () => {
      console.log(`✅ MongoDB connected: ${conn.host}:${conn.port}/${conn.name}`);
    });

    conn.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    conn.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
    });

    console.log(`✅ MongoDB connected to: ${MONGODB_URI.replace(/\/\/.*@/, '//***@')}`);
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error);
    process.exit(1);
  }
}

/**
 * Creates a new Mongoose client session that supports multi-document ACID transactions.
 * The caller is responsible for committing or aborting the session.
 */
export async function createSession(): Promise<mongoose.ClientSession> {
  return mongoose.startSession();
}

export default mongoose;
