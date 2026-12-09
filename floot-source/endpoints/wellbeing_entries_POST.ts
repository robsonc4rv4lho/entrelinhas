import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
import { calcularIndiceExploratorio, VERSAO_MAPA_AUTORRELATO } from "../helpers/who5-explorer";
import { schema } from "./wellbeing_entries_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const date = new Date(`${input.entryDate}T12:00:00.000Z`);
    const who5 = input.who5Answers ?? null;
    const who5RawScore = who5 ? who5.reduce((sum, value) => sum + value, 0) : null;
    const who5PercentScore = who5RawScore === null ? null : who5RawScore * 4;
    const resultadoWho5 = { ...calcularIndiceExploratorio({ escalasPorPergunta: input.dailyAnswers }), dataCalculo: new Date().toISOString(), versaoMapa: VERSAO_MAPA_WHO5, versaoQuestionario: "v3", questionSnapshot: input.questionSnapshot ?? null, tipoCalculo: "registro-novo" };
    await db.insertInto("wellbeingEntries").values({
      userId: String(user.id),
      entryDate: date,
      dailyAnswers: input.dailyAnswers,
      reflectionNote: input.reflectionNote,
      who5Answers: who5,
      who5RawScore,
      who5PercentScore,
      resultadoWho5,
    }).onConflict((oc) => oc.columns(["userId", "entryDate"]).doUpdateSet((eb) => ({
      dailyAnswers: eb.ref("excluded.dailyAnswers"),
      reflectionNote: eb.ref("excluded.reflectionNote"),
      who5Answers: who5 ?? eb.ref("wellbeingEntries.who5Answers"),
      who5RawScore: who5RawScore ?? eb.ref("wellbeingEntries.who5RawScore"),
      who5PercentScore: who5PercentScore ?? eb.ref("wellbeingEntries.who5PercentScore"),
      resultadoWho5,
      updatedAt: new Date(),
    }))).execute();
    await db.insertInto("wellbeingPreferences").values({ userId: String(user.id), reminderEnabled: true, reminderTime: "20:00", timezone: "America/Sao_Paulo" }).onConflict((oc) => oc.column("userId").doNothing()).execute();
    return new Response(superjson.stringify({ success: true, who5RawScore, who5PercentScore }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    console.error("Wellbeing entry save failed", error instanceof Error ? error.message : "unknown error");
    return new Response(superjson.stringify({ error: authError ? "Sua sessão expirou. Entre novamente." : "Não foi possível salvar o registro. Confira as respostas e tente de novo." }), { status: authError ? 401 : 400, headers: { "Content-Type": "application/json" } });
  }
}
