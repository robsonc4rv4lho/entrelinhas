import { sql } from "kysely";
import superjson from "superjson";
import { db } from "../helpers/db";

export async function handle() {
  try {
    await sql`CREATE TABLE IF NOT EXISTS app_feature_flags (feature_key text PRIMARY KEY, enabled boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now())`.execute(db);
    await sql`INSERT INTO app_feature_flags (feature_key, enabled) VALUES ('breathing_pause', true) ON CONFLICT (feature_key) DO NOTHING`.execute(db);
    const result = await sql<{ enabled: boolean }>`SELECT enabled FROM app_feature_flags WHERE feature_key = 'breathing_pause'`.execute(db);
    return new Response(superjson.stringify({ enabled: result.rows[0]?.enabled ?? true }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new Response(superjson.stringify({ enabled: false }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
}
