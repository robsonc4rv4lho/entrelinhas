import superjson from "superjson";
import { ensureDeviceSession, getActiveStorageScope, isAccountMode } from "./apiBridge";
import { finishClear, getPendingEntries, hasClearPending, markEntrySynced } from "./offlineStore";

async function send(path: string, body?: unknown): Promise<boolean> {
  try {
    const response = await fetch(`/_api/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: superjson.stringify(body) }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function syncPendingEntries(): Promise<boolean> {
  if (!navigator.onLine || !isAccountMode()) return false;
  const user = await ensureDeviceSession();
  if (!user || user.isAnonymous) return false;

  const scope = getActiveStorageScope();
  if (await hasClearPending(scope)) {
    if (!await send("wellbeing_clear", {})) return false;
    await finishClear(scope);
  }

  for (const entry of await getPendingEntries(scope)) {
    const { scope: _scope, syncStatus: _syncStatus, ...payload } = entry;
    if (!await send("wellbeing_entries", payload)) return false;
    await markEntrySynced(entry.entryDate, entry, scope);
  }
  return true;
}
