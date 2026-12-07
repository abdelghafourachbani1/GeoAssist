import mongoose from 'mongoose';

export async function connectDB(uri = process.env.MONGODB_URI) {
    await mongoose.connect(uri);
    return mongoose.connection;
}