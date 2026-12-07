import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
   10	    await sql`CREATE TABLE IF NOT EXISTS wellbeing_reflections (
   11	      id BIGSERIAL PRIMARY KEY,
   12	      user_id BIGINT NOT NULL,
   13	      entry_date DATE NOT NULL,
   14	      emotion VARCHAR(100) NOT NULL DEFAULT '',
   15	      situation TEXT NOT NULL DEFAULT '',
   16	      thought TEXT NOT NULL DEFAULT '',
   17	      next_action TEXT NOT NULL DEFAULT '',
   18	      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   19	      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   20	      UNIQUE (user_id, entry_date)
   21	    )`.execute(db);
   22	    const result = await sql<{ entry_date: string; emotion: string; situation: string; thought: string; next_action: string; updated_at: Date }>`
   23	      SELECT entry_date::text AS entry_date, emotion, situation, thought, next_action, updated_at
   24	      FROM wellbeing_reflections WHERE user_id = ${String(user.id)} ORDER BY entry_date DESC LIMIT 365
   25	    `.execute(db);
   26	    const reflections = result.rows.map((row) => ({ entryDate: row.entry_date, emotion: row.emotion, situation: row.situation, thought: row.thought, nextAction: row.next_action, updatedAt: new Date(row.updated_at).toISOString() }));
   27	    return new Response(superjson.stringify({ reflections }), { headers: { "Content-Type": "application/json" } });
   28	  } catch (error) {
   29	    const authError = error instanceof NotAuthenticatedError;
   30	    console.error("Wellbeing reflection load failed", error instanceof Error ? error.message : "unknown error");
   31	    return new Response(superjson.stringify({ error: authError ? "Sua sessão expirou. Entre novamente." : "Não foi possível carregar as reflexões." }), { status: authError ? 401 : 500, headers: { "Content-Type": "application/json" } });
   32	  }
   33	}