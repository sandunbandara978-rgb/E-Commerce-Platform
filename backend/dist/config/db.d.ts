import mongoose from 'mongoose';
export declare function connectDB(): Promise<void>;
/**
 * Creates a new Mongoose client session that supports multi-document ACID transactions.
 * The caller is responsible for committing or aborting the session.
 */
export declare function createSession(): Promise<mongoose.ClientSession>;
export default mongoose;
//# sourceMappingURL=db.d.ts.map