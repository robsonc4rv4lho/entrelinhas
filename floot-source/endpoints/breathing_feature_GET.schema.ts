import superjson from "superjson";

export type BreathingFeatureOutput = { enabled: boolean };
export const getBreathingFeature = async (): Promise<BreathingFeatureOutput> => {
  const response = await fetch("/_api/breathing_feature", { method: "GET", credentials: "include", cache: "no-store" });
  const body = superjson.parse<BreathingFeatureOutput>(await response.text());
  return body;
};
