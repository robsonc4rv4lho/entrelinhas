import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../helpers/getSetServerSession";
import type { JsonValue } from "../helpers/schema";
import { schema } from "./wellbeing_push_POST.schema";

function identityOf(sub: Record<string, unknown>): string | null {
  for (const key of ["endpoint", "fcmToken", "apnsToken"]) if (typeof sub[key] === "string" && (sub[key] as string).length > 0) return sub[key] as string;
  return null;
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.action === "upsert") {
      if (!input.subscription) throw new Error("Assinatura de notificação ausente.");
      const identity = identityOf(input.subscription);
      if (!identity) throw new Error("Assinatura de notificação inválida.");
      const subscription = input.subscription as JsonValue;
      await db.insertInto("wellbeingPushSubscriptions").values({ userId: String(user.id), identity, subscription }).onConflict((oc) => oc.column("identity").doUpdateSet({ userId: String(user.id), subscription, updatedAt: new Date() })).execute();
      await db.insertInto("wellbeingPreferences").values({ userId: String(user.id), reminderEnabled: true, reminderTime: "20:00", timezone: "America/Sao_Paulo" }).onConflict((oc) => oc.column("userId").doUpdateSet({ reminderEnabled: true, updatedAt: new Date() })).execute();
    } else if (input.action === "delete" && input.identity) {
      await db.deleteFrom("wellbeingPushSubscriptions").where("userId", "=", String(user.id)).where("identity", "=", input.identity).execute();
    } else if (input.action === "clear") {
      await db.deleteFrom("wellbeingPushSubscriptions").where("userId", "=", String(user.id)).execute();
      await db.insertInto("wellbeingPreferences").values({ userId: String(user.id), reminderEnabled: false, reminderTime: "20:00", timezone: "America/Sao_Paulo" }).onConflict((oc) => oc.column("userId").doUpdateSet({ reminderEnabled: false, updatedAt: new Date() })).execute();
    }
    if (input.reminderEnabled !== undefined) {
      await db.insertInto("wellbeingPreferences").values({ userId: String(user.id), reminderEnabled: input.reminderEnabled, reminderTime: "20:00", timezone: "America/Sao_Paulo" }).onConflict((oc) => oc.column("userId").doUpdateSet({ reminderEnabled: input.reminderEnabled!, updatedAt: new Date() })).execute();
    }
    return new Response(superjson.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const authError = error instanceof NotAuthenticatedError;
    return new Response(superjson.stringify({ error: authError ? "Entre na sua conta para gerenciar notificações." : error instanceof Error ? error.message : "Não foi possível atualizar notificações." }), { status: authError ? 401 : 400, headers: { "Content-Type": "application/json" } });
  }
}
