import { z } from "zod";

export const inviteSchema = z.object({
  email: z.email("Adresse e-mail invalide"),
  role: z.enum(["admin", "member", "viewer"]),
});

export type InviteInput = z.infer<typeof inviteSchema>;
