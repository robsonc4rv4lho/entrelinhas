import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ action: z.enum(["upsert", "delete", "clear", "preferences"]), identity: z.string().min(1).max(4096).optional(), subscription: z.record(z.unknown()).optional(), reminderEnabled: z.boolean().optional() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true };
export const postWellbeingPush = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/wellbeing_push", { method: "POST", credentials: "include", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const result = superjson.parse<OutputType | { error: string }>(await response.text());
  if (!response.ok || "error" in result) throw new Error("error" in result ? result.error : "Não foi possível atualizar as notificações.");
  return result;
};
