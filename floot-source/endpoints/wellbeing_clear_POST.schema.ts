import superjson from "superjson";
export type OutputType = { success: true };
export const postWellbeingClear = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/wellbeing_clear", { method: "POST", credentials: "include", body: superjson.stringify({}), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const result = superjson.parse<OutputType | { error: string }>(await response.text());
  if (!response.ok || "error" in result) throw new Error("error" in result ? result.error : "Não foi possível apagar os registros.");
  return result;
};
