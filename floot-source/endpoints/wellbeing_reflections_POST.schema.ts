import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  section: z.enum(["compreender", "agir", "completa"]).default("completa"),
  emotion: z.string().max(100).default(""),
  situation: z.string().max(4000).default(""),
  thought: z.string().max(4000).default(""),
   10	  nextAction: z.string().max(2000).default(""),
   11	});
   12	export type InputType = z.infer<typeof schema>;
   13	export const postWellbeingReflection = async (body: InputType, init?: RequestInit) => {
   14	  const response = await fetch("/_api/wellbeing_reflections", { method: "POST", credentials: "include", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
   15	  const result = superjson.parse<{ success: true } | { error: string }>(await response.text());
   16	  if (!response.ok || "error" in result) throw new Error("error" in result ? result.error : "Não foi possível salvar a reflexão.");
   17	  return result;
   18	};