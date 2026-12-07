import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
import { schema } from "./wellbeing_reflections_POST.schema";

export async function handle(request: Request) {
  try {
   10	    const { user } = await getServerUserSession(request);
   11	    const input = schema.parse(superjson.parse(await request.text()));
   12	    await sql`CREATE TABLE IF NOT EXISTS wellbeing_reflections (
   13	      id BIGSERIAL PRIMARY KEY,
   14	      user_id BIGINT NOT NULL,
   15	      entry_date DATE NOT NULL,
   16	      emotion VARCHAR(100) NOT NULL DEFAULT '',
   17	      situation TEXT NOT NULL DEFAULT '',
   18	      thought TEXT NOT NULL DEFAULT '',
   19	      next_action TEXT NOT NULL DEFAULT '',
   20	      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   21	      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   22	      UNIQUE (user_id, entry_date)
   23	    )`.execute(db);
   24	    if (input.section === "compreender") {
   25	      await sql`INSERT INTO wellbeing_reflections (user_id, entry_date, emotion, situation, thought)
   26	        VALUES (${String(user.id)}, ${input.entryDate}::date, ${input.emotion}, ${input.situation}, ${input.thought})
   27	        ON CONFLICT (user_id, entry_date) DO UPDATE SET emotion = EXCLUDED.emotion,
   28	        situation = EXCLUDED.situation, thought = EXCLUDED.thought, updated_at = NOW()`.execute(db);
   29	    } else if (input.section === "agir") {
   30	      await sql`INSERT INTO wellbeing_reflections (user_id, entry_date, emotion, next_action)
   31	        VALUES (${String(user.id)}, ${input.entryDate}::date, ${input.emotion}, ${input.nextAction})
   32	        ON CONFLICT (user_id, entry_date) DO UPDATE SET emotion = EXCLUDED.emotion,
   33	        next_action = EXCLUDED.next_action, updated_at = NOW()`.execute(db);
   34	    } else {
   35	      await sql`INSERT INTO wellbeing_reflections (user_id, entry_date, emotion, situation, thought, next_action)
   36	        VALUES (${String(user.id)}, ${input.entryDate}::date, ${input.emotion}, ${input.situation}, ${input.thought}, ${input.nextAction})
   37	        ON CONFLICT (user_id, entry_date) DO UPDATE SET emotion = EXCLUDED.emotion, situation = EXCLUDED.situation,
   38	        thought = EXCLUDED.thought, next_action = EXCLUDED.next_action, updated_at = NOW()`.execute(db);
   39	    }
   40	    return new Response(superjson.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
   41	  } catch (error) {
   42	    const authError = error instanceof NotAuthenticatedError;
   43	    console.error("Wellbeing reflection save failed", error instanceof Error ? error.message : "unknown error");
   44	    return new Response(superjson.stringify({ error: authError ? "Sua sessão expirou. Entre novamente." : "Não foi possível salvar a reflexão. Tente novamente." }), { status: authError ? 401 : 400, headers: { "Content-Type": "application/json" } });
   45	  }
   46	}