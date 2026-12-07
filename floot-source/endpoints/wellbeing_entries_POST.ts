import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
import { calcularIndiceExploratorio, VERSAO_MAPA_WHO5 } from "../helpers/who5-explorer";
import { schema } from "./wellbeing_entries_POST.schema";

export async function handle(request: Request) {
  try {
   10	    const { user } = await getServerUserSession(request);
   11	    const input = schema.parse(superjson.parse(await request.text()));
   12	    const date = new Date(`${input.entryDate}T12:00:00.000Z`);
   13	    const who5 = input.who5Answers ?? null;
   14	    const who5RawScore = who5 ? who5.reduce((sum, value) => sum + value, 0) : null;
   15	    const who5PercentScore = who5RawScore === null ? null : who5RawScore * 4;
   16	    const resultadoWho5 = { ...calcularIndiceExploratorio({ escalasPorPergunta: input.dailyAnswers }), dataCalculo: new Date().toISOString(), versaoMapa: VERSAO_MAPA_WHO5, versaoQuestionario: "v2", questionSnapshot: input.questionSnapshot ?? null, tipoCalculo: "registro-novo" };
   17	    await db.insertInto("wellbeingEntries").values({
   18	      userId: String(user.id),
   19	      entryDate: date,
   20	      dailyAnswers: input.dailyAnswers,
   21	      reflectionNote: input.reflectionNote,
   22	      who5Answers: who5,
   23	      who5RawScore,
   24	      who5PercentScore,
   25	      resultadoWho5,
   26	    }).onConflict((oc) => oc.columns(["userId", "entryDate"]).doUpdateSet((eb) => ({
   27	      dailyAnswers: eb.ref("excluded.dailyAnswers"),
   28	      reflectionNote: eb.ref("excluded.reflectionNote"),
   29	      who5Answers: who5 ?? eb.ref("wellbeingEntries.who5Answers"),
   30	      who5RawScore: who5RawScore ?? eb.ref("wellbeingEntries.who5RawScore"),
   31	      who5PercentScore: who5PercentScore ?? eb.ref("wellbeingEntries.who5PercentScore"),
   32	      resultadoWho5,
   33	      updatedAt: new Date(),
   34	    }))).execute();
   35	    await db.insertInto("wellbeingPreferences").values({ userId: String(user.id), reminderEnabled: true, reminderTime: "20:00", timezone: "America/Sao_Paulo" }).onConflict((oc) => oc.column("userId").doNothing()).execute();
   36	    return new Response(superjson.stringify({ success: true, who5RawScore, who5PercentScore }), { headers: { "Content-Type": "application/json" } });
   37	  } catch (error) {
   38	    const authError = error instanceof NotAuthenticatedError;
   39	    console.error("Wellbeing entry save failed", error instanceof Error ? error.message : "unknown error");
   40	    return new Response(superjson.stringify({ error: authError ? "Sua sessão expirou. Entre novamente." : "Não foi possível salvar o registro. Confira as respostas e tente de novo." }), { status: authError ? 401 : 400, headers: { "Content-Type": "application/json" } });
   41	  }
   42	}