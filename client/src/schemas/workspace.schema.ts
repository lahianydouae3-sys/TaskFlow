import { z } from "zod";

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, "Au moins 2 caractères").max(60, "60 caractères maximum"),
  description: z.string().max(200, "200 caractères maximum").optional(),
  color: z.string(),
});

export type WorkspaceInput = z.infer<typeof workspaceSchema>;
