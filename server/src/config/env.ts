import { z } from "zod";

// Valide les variables d'environnement au démarrage : si une est
// invalide, le serveur refuse de démarrer avec un message clair.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI est requis"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET doit contenir au moins 32 caractères"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  // Envoi d'e-mails (optionnel) : ex. smtps://user:motdepasse@smtp.exemple.com:465
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default("TaskFlow <no-reply@taskflow.local>"),
  // Une ou plusieurs origines autorisées (séparées par des virgules).
  CLIENT_URL: z
    .string()
    .default("http://localhost:5173")
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().url()).min(1)),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Variables d'environnement invalides :");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
