import superjson from "superjson";

export type AdminDashboardOutput = {
  generatedAt: string;
  totals: { totalUsers: number; newUsers7d: number; newUsers30d: number; activeToday: number; active7d: number; entries7d: number; entries30d: number; weeklyAdherencePercent: number };
  retention: { cohortSize: number; returnedUsers: number; percent: number | null; description: string };
  dailyActivity: { day: string; entries: number; activeUsers: number }[];
  registeredUsers: { displayName: string; email: string; createdAt: string | null; lastAccessed: string | null }[];
  privacy: string;
};

export const getWellbeingAdmin = async (init?: RequestInit): Promise<AdminDashboardOutput> => {
  const response = await fetch("/_api/wellbeing_admin", { method: "GET", credentials: "include", cache: "no-store", ...init });
  const body = superjson.parse<AdminDashboardOutput | { error: string }>(await response.text());
  if (!response.ok || "error" in body) throw new Error("error" in body ? body.error : "Não foi possível carregar o painel administrativo.");
  return body;
};
