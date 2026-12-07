import { sql } from "kysely";
import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";

function dateInBrasilia(date: Date, offsetDays = 0): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? "00";
  const day = new Date(`${part("year")}-${part("month")}-${part("day")}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + offsetDays);
  return day.toISOString().slice(0, 10);
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") {
      return new Response(superjson.stringify({ error: "Você não tem permissão para acessar o painel administrativo." }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    const today = dateInBrasilia(new Date());
    const tomorrow = dateInBrasilia(new Date(), 1);
    const start7 = dateInBrasilia(new Date(), -6);
    const start30 = dateInBrasilia(new Date(), -29);
    const cohortStart = new Date(`${dateInBrasilia(new Date(), -14)}T00:00:00-03:00`);
    const cohortEnd = new Date(`${dateInBrasilia(new Date(), -7)}T00:00:00-03:00`);

    const totalsResult = await sql<{
      totalUsers: number; newUsers7d: number; newUsers30d: number;
      activeToday: number; active7d: number; entries7d: number; entries30d: number;
    }>`SELECT
      (SELECT COUNT(*)::int FROM users) AS "totalUsers",
      (SELECT COUNT(*)::int FROM users WHERE created_at >= ${new Date(Date.now() - 7 * 86400000)}) AS "newUsers7d",
      (SELECT COUNT(*)::int FROM users WHERE created_at >= ${new Date(Date.now() - 30 * 86400000)}) AS "newUsers30d",
      (SELECT COUNT(DISTINCT user_id)::int FROM wellbeing_entries WHERE entry_date >= ${today}::date AND entry_date < ${tomorrow}::date) AS "activeToday",
      (SELECT COUNT(DISTINCT user_id)::int FROM wellbeing_entries WHERE entry_date >= ${start7}::date AND entry_date < ${tomorrow}::date) AS "active7d",
      (SELECT COUNT(*)::int FROM wellbeing_entries WHERE entry_date >= ${start7}::date AND entry_date < ${tomorrow}::date) AS "entries7d",
      (SELECT COUNT(*)::int FROM wellbeing_entries WHERE entry_date >= ${start30}::date AND entry_date < ${tomorrow}::date) AS "entries30d"`.execute(db);

    const activityResult = await sql<{ day: string; entries: number; activeUsers: number }>`SELECT
      entry_date::text AS day,
      COUNT(*)::int AS entries,
      COUNT(DISTINCT user_id)::int AS "activeUsers"
      FROM wellbeing_entries
      WHERE entry_date >= ${start7}::date AND entry_date < ${tomorrow}::date
      GROUP BY entry_date
      ORDER BY entry_date`.execute(db);

    // Personal account details are returned only after the admin role check above.
    // Keep wellbeing answers and reflection content out of this directory.
    const registeredUsersResult = await sql<{
      displayName: string; email: string; createdAt: Date | null; lastAccessed: Date | null;
    }>`SELECT
      u.display_name AS "displayName",
      u.email AS email,
      u.created_at AS "createdAt",
      MAX(s.last_accessed) AS "lastAccessed"
      FROM users u
      LEFT JOIN sessions s ON s.user_id = u.id
      GROUP BY u.id, u.display_name, u.email, u.created_at
      ORDER BY u.created_at DESC NULLS LAST, u.id DESC
      LIMIT 100`.execute(db);

    const retentionResult = await sql<{ cohortSize: number; returnedUsers: number }>`SELECT
      COUNT(*)::int AS "cohortSize",
      COUNT(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM wellbeing_entries e
        WHERE e.user_id = u.id AND e.entry_date >= ${start7}::date AND e.entry_date < ${tomorrow}::date
      ))::int AS "returnedUsers"
      FROM users u WHERE u.created_at >= ${cohortStart} AND u.created_at < ${cohortEnd}`.execute(db);

    const totals = totalsResult.rows[0];
    const retention = retentionResult.rows[0];
    return new Response(superjson.stringify({
      generatedAt: new Date().toISOString(),
      totals: {
        totalUsers: Number(totals?.totalUsers ?? 0), newUsers7d: Number(totals?.newUsers7d ?? 0),
        newUsers30d: Number(totals?.newUsers30d ?? 0), activeToday: Number(totals?.activeToday ?? 0),
        active7d: Number(totals?.active7d ?? 0), entries7d: Number(totals?.entries7d ?? 0), entries30d: Number(totals?.entries30d ?? 0),
        weeklyAdherencePercent: Number(totals?.totalUsers ?? 0) ? Math.round(Number(totals?.active7d ?? 0) / Number(totals?.totalUsers ?? 1) * 100) : 0,
      },
      retention: {
        cohortSize: Number(retention?.cohortSize ?? 0), returnedUsers: Number(retention?.returnedUsers ?? 0),
        percent: Number(retention?.cohortSize ?? 0) ? Math.round(Number(retention?.returnedUsers ?? 0) / Number(retention?.cohortSize ?? 1) * 100) : null,
        description: "Percentual de pessoas cadastradas entre 8 e 14 dias atrás que registraram ao menos um check-in nos últimos 7 dias.",
      },
      dailyActivity: activityResult.rows.map((row) => ({ day: row.day, entries: Number(row.entries), activeUsers: Number(row.activeUsers) })),
      registeredUsers: registeredUsersResult.rows.map((row) => ({
        displayName: row.displayName,
        email: row.email,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
        lastAccessed: row.lastAccessed ? new Date(row.lastAccessed).toISOString() : null,
      })),
      privacy: "A lista administrativa exibe apenas dados de cadastro e acesso (nome, e-mail e datas). Respostas do check-in, pontuações e textos de reflexão não são retornados.",
    }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    return new Response(superjson.stringify({ error: authError ? "Entre na sua conta para acessar o painel." : "Não foi possível carregar as métricas administrativas." }), { status: authError ? 401 : 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
}
