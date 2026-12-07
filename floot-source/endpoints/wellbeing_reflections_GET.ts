import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    await sql`CREATE TABLE IF NOT EXISTS wellbeing_reflections (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL,
      entry_date DATE NOT NULL,
      emotion VARCHAR(100) NOT NULL DEFAULT '',
      situation TEXT NOT NULL DEFAULT '',
      thought TEXT NOT NULL DEFAULT '',
      next_action TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, entry_date)
    )`.execute(db);
    const result = await sql<{ entry_date: string; emotion: string; situation: string; thought: string; next_action: string; updated_at: Date }>`
      SELECT entry_date::text AS entry_date, emotion, situation, thought, next_action, updated_at
      FROM wellbeing_reflections WHERE user_id = ${String(user.id)} ORDER BY entry_date DESC LIMIT 365
    `.execute(db);
    const reflections = result.rows.map((row) => ({ entryDate: row.entry_date, emotion: row.emotion, situation: row.situation, thought: row.thought, nextAction: row.next_action, updatedAt: new Date(row.updated_at).toISOString() }));
    return new Response(superjson.stringify({ reflections }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    console.error("Wellbeing reflection load failed", error instanceof Error ? error.message : "unknown error");
    return new Response(superjson.stringify({ error: authError ? "Sua sessão expirou. Entre novamente." : "Não foi possível carregar as reflexões." }), { status: authError ? 401 : 500, headers: { "Content-Type": "application/json" } });
  }
}
