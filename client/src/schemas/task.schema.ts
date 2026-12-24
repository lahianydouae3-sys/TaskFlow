import { z } from "zod";

export const taskSchema = z
  .object({
    title: z.string().trim().min(2, "Au moins 2 caractères").max(120, "120 caractères maximum"),
    description: z.string().max(2000, "2000 caractères maximum").optional(),
    status: z.enum(["todo", "in_progress", "in_review", "done"]),
    priority: z.enum(["low", "medium", "high", "urgent"]),
    assigneeIds: z.array(z.string()),
    labels: z.string(),
    startDate: z.string().optional(),
    dueDate: z.string().optional(),
  })
  .refine((v) => !v.startDate || !v.dueDate || v.dueDate >= v.startDate, {
    path: ["dueDate"],
    message: "L’échéance doit être après le début",
  });

export type TaskFormValues = z.infer<typeof taskSchema>;
