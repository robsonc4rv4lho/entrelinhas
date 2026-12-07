import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dailyAnswers: z.array(z.number().int().min(0).max(5)).length(10),
  reflectionNote: z.string().max(4000).default(""),
  who5Answers: z.array(z.number().int().min(0).max(5)).length(5).nullable().optional(),
  questionSnapshot: z.array(z.object({ title: z.string().min(1).max(180), scale: z.array(z.string().min(1).max(100)).length(5) })).length(10).optional(),
   10	});
   11	export type InputType = z.infer<typeof schema>;
   12	export type OutputType = { success: true; who5RawScore: number | null; who5PercentScore: number | null };
   13	export const postWellbeingEntry = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
   14	  const response = await fetch("/_api/wellbeing_entries", { method: "POST", credentials: "include", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
   15	  const result = superjson.parse<OutputType | { error: string }>(await response.text());
   16	  if (!response.ok || "error" in result) throw new Error("error" in result ? result.error : "Não foi possível salvar.");
   17	  return result;
   18	};