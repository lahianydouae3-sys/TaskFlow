import nodemailer from "nodemailer";
import { env, isProd } from "../config/env.js";

const transport = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

export async function sendPasswordReset(to: string, link: string): Promise<void> {
  if (!transport) {
    // Sans SMTP : le lien n'est affiché qu'en développement (jamais dans les logs de production).
    console.log(isProd ? "⚠️  SMTP_URL absent : e-mail de réinitialisation non envoyé" : `📧 [dev] ${to} → ${link}`);
    return;
  }
  await transport.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "Réinitialisation de votre mot de passe TaskFlow",
    text: `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
  });
}
