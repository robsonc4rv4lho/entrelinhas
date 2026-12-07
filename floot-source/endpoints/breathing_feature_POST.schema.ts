import superjson from "superjson";

export const setBreathingFeature = async (enabled: boolean): Promise<{ enabled: boolean }> => {
  const response = await fetch("/_api/breathing_feature", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) });
  const body = superjson.parse<{ enabled: boolean } | { error: string }>(await response.text());
  if (!response.ok || "error" in body) throw new Error("error" in body ? body.error : "Não foi possível atualizar a ferramenta.");
  return body;
};
