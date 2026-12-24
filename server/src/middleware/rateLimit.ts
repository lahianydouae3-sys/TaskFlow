import { rateLimit } from "express-rate-limit";
import { isProd } from "../config/env.js";

// Anti brute-force sur login / register / forgot-password.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 20 : 500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes" },
});
