import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    await db.deleteFrom("wellbeingEntries").where("userId", "=", String(user.id)).execute();
    await db.deleteFrom("wellbeingReflections").where("userId", "=", String(user.id)).execute();
    return new Response(superjson.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    return new Response(superjson.stringify({ error: authError ? "Entre novamente para apagar seus registros." : "Não foi possível apagar seus registros." }), { status: authError ? 401 : 500, headers: { "Content-Type": "application/json" } });
  }
}
