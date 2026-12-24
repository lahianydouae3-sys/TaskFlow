import { z } from "zod";

export const projectSchema = z
  .object({
    name: z.string().trim().min(2, "Au moins 2 caractères").max(80, "80 caractères maximum"),
    description: z.string().max(300, "300 caractères maximum").optional(),
    workspaceId: z.string().min(1, "Choisissez un workspace"),
    status: z.enum(["active", "on_hold", "completed", "archived"]),
    startDate: z.string().min(1, "Date de début requise"),
    endDate: z.string().min(1, "Date de fin requise"),
    color: z.string(),
    memberIds: z.array(z.string()),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "La fin doit être après le début",
  });

export type ProjectInput = z.infer<typeof projectSchema>;
