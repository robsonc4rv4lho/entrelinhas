import { db } from "./db";
import { sendPushNotifications } from "@floot/push";

function localDate(timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export async function sendWellbeingNudge() {
  const preferences = await db.selectFrom("wellbeingPreferences").selectAll().where("reminderEnabled", "=", true).where("reminderTime", "=", "20:00").where("timezone", "=", "America/Sao_Paulo").execute();
  let sent = 0;
  for (const preference of preferences) {
    const today = localDate(preference.timezone);
    const lastDate = preference.lastReminderDate instanceof Date ? preference.lastReminderDate.toISOString().slice(0, 10) : preference.lastReminderDate ? String(preference.lastReminderDate).slice(0, 10) : null;
    if (lastDate === today) continue;
    const subscriptions = await db.selectFrom("wellbeingPushSubscriptions").select(["id", "identity", "subscription"]).where("userId", "=", String(preference.userId)).execute();
    if (!subscriptions.length) continue;
    const results = await sendPushNotifications(subscriptions.map((row) => row.subscription as Parameters<typeof sendPushNotifications>[0][number]), {
      title: "Um momento para você",
      body: "Seu check-in do Entrelinhas está esperando. Como foi seu dia?",
      url: "/",
      tag: `entrelinhas-checkin-${today}`,
      data: { kind: "daily-wellbeing-checkin", date: today },
    });
    const gone = results.map((result, index) => result.gone ? subscriptions[index].identity : null).filter((identity): identity is string => !!identity);
    if (gone.length) await db.deleteFrom("wellbeingPushSubscriptions").where("identity", "in", gone).execute();
    await db.updateTable("wellbeingPreferences").set({ lastReminderDate: new Date(`${today}T12:00:00.000Z`), updatedAt: new Date() }).where("userId", "=", preference.userId).execute();
    sent += results.filter((result) => result.success).length;
  }
  return { sent };
}
