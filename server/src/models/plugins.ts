import type { Schema } from "mongoose";

// Sérialisation JSON alignée sur le front : `id` (string) à la place de `_id`,
// pas de `__v`, et jamais de champs sensibles.
export function jsonTransform(schema: Schema, hidden: string[] = []) {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret._id;
      delete ret.updatedAt;
      for (const key of hidden) delete ret[key];
      return ret;
    },
  });
}
