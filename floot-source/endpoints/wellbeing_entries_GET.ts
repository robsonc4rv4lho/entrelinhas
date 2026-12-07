import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const migrationRows = await db.selectFrom("wellbeingEntries").selectAll().where("userId", "=", String(user.id)).orderBy("entryDate", "desc").execute();
   10	    // Migração idempotente por usuário: só preenche registros sem resultado salvo.
   11	    for (const row of migrationRows) {
   12	      if (row.resultadoWho5) continue;
   13	      const dailyAnswers = Array.isArray(row.dailyAnswers) ? row.dailyAnswers as number[] : [];
   14	      const resultadoWho5 = { indiceGeral: null, eixos: { disposicao: null, energia: null, sentido: null, resiliencia: null, vinculos: null }, aviso: "Este registro pertence a uma versão anterior das perguntas. Para evitar uma interpretação incorreta, ele foi preservado sem gerar um novo índice.", dataCalculo: new Date().toISOString(), versaoMapa: "legado-v1", versaoQuestionario: "v1-legacy", tipoCalculo: "migracao-historico" };
   15	      await db.updateTable("wellbeingEntries").set({ resultadoWho5 }).where("id", "=", row.id).where("userId", "=", String(user.id)).where("resultadoWho5", "is", null).execute();
   16	    }
   17	    const rows = await db.selectFrom("wellbeingEntries").selectAll().where("userId", "=", String(user.id)).orderBy("entryDate", "desc").limit(365).execute();
   18	    const preference = await db.selectFrom("wellbeingPreferences").select(["reminderEnabled", "reminderTime", "timezone"]).where("userId", "=", String(user.id)).executeTakeFirst();
   19	    const entries = rows.map((row) => ({
   20	      id: String(row.id),
   21	      entryDate: row.entryDate instanceof Date ? row.entryDate.toISOString().slice(0, 10) : String(row.entryDate).slice(0, 10),
   22	      dailyAnswers: Array.isArray(row.dailyAnswers) ? row.dailyAnswers as number[] : [],
   23	      reflectionNote: row.reflectionNote,
   24	      who5Answers: Array.isArray(row.who5Answers) ? row.who5Answers as number[] : null,
   25	      who5RawScore: row.who5RawScore,
   26	      who5PercentScore: row.who5PercentScore,
   27	      resultadoWho5: row.resultadoWho5 ?? null,
   28	    }));
   29	    return new Response(superjson.stringify({ entries, preferences: preference ?? { reminderEnabled: true, reminderTime: "20:00", timezone: "America/Sao_Paulo" } }), { headers: { "Content-Type": "application/json" } });
   30	  } catch (error) {
   31	    return new Response(superjson.stringify({ error: error instanceof NotAuthenticatedError ? "Entre na sua conta para acessar seus registros." : "Não foi possível carregar os registros." }), { status: error instanceof NotAuthenticatedError ? 401 : 500, headers: { "Content-Type": "application/json" } });
   32	  }
   33	}