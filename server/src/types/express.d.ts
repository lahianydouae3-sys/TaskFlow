export {};

declare global {
  namespace Express {
    interface Request {
      /** Renseigné par requireAuth. */
      userId: string;
    }
  }
}
