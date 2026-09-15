"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
exports.createSession = createSession;
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce?replicaSet=rs0';
async function connectDB() {
    try {
        mongoose_1.default.set('strictQuery', true);
        await mongoose_1.default.connect(MONGODB_URI, {
            // These settings are important for replica set / transaction support
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        const conn = mongoose_1.default.connection;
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
    }
    catch (error) {
        console.error('❌ Failed to connect to MongoDB:', error);
        process.exit(1);
    }
}
/**
 * Creates a new Mongoose client session that supports multi-document ACID transactions.
 * The caller is responsible for committing or aborting the session.
 */
async function createSession() {
    return mongoose_1.default.startSession();
}
exports.default = mongoose_1.default;
//# sourceMappingURL=db.js.map