import superjson from "superjson";

export type SavedReflection = { entryDate: string; emotion: string; situation: string; thought: string; nextAction: string; updatedAt: string };
export const getWellbeingReflections = async (init?: RequestInit): Promise<{ reflections: SavedReflection[] }> => {
  const response = await fetch("/_api/wellbeing_reflections", { method: "GET", credentials: "include", ...init });
  const result = superjson.parse<{ reflections: SavedReflection[] } | { error: string }>(await response.text());
  if (!response.ok || "error" in result) throw new Error("error" in result ? result.error : "Não foi possível carregar as reflexões.");
  return result;
};