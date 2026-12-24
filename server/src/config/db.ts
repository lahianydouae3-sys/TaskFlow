import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDb(): Promise<void> {
  mongoose.connection.on("disconnected", () => console.warn("⚠️  MongoDB déconnecté"));
  mongoose.connection.on("reconnected", () => console.log("✅ MongoDB reconnecté"));
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log(`✅ MongoDB connecté (${mongoose.connection.name})`);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}

// 0 disconnected · 1 connected · 2 connecting · 3 disconnecting
const STATES = ["disconnected", "connected", "connecting", "disconnecting"];
export const dbState = (): string => STATES[mongoose.connection.readyState] ?? "unknown";
