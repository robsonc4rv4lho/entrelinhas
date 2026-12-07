import { sql } from "kysely";
import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "Somente administradores podem alterar essa ferramenta." }), { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    const body = await request.json() as { enabled?: unknown };
    if (typeof body.enabled !== "boolean") return new Response(superjson.stringify({ error: "Informe se a ferramenta deve ficar habilitada." }), { status: 400, headers: { "Content-Type": "application/json" } });
    await sql`CREATE TABLE IF NOT EXISTS app_feature_flags (feature_key text PRIMARY KEY, enabled boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now())`.execute(db);
    await sql`INSERT INTO app_feature_flags (feature_key, enabled, updated_at) VALUES ('breathing_pause', ${body.enabled}, now()) ON CONFLICT (feature_key) DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()`.execute(db);
    return new Response(superjson.stringify({ enabled: body.enabled }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    return new Response(superjson.stringify({ error: authError ? "Entre na sua conta administrativa." : "Não foi possível atualizar a ferramenta." }), { status: authError ? 401 : 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
}
