import type { Entry } from "../floot-source/endpoints/wellbeing_entries_GET.schema";

export type StoredEntry = Entry & { scope: string; syncStatus: "local" | "pending" | "synced" };
const DB_NAME = "entrelinhas-local";
const DB_VERSION = 2;
const LEGACY_ENTRIES = "entries";
const ENTRIES = "entriesByScope";
const META = "meta";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const tx = request.transaction!;
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "key" });
      if (!db.objectStoreNames.contains(ENTRIES)) {
        const scoped = db.createObjectStore(ENTRIES, { keyPath: ["scope", "entryDate"] });
        scoped.createIndex("scope", "scope", { unique: false });

        // Existing records have no reliable account owner. Preserve them as device-only.
        if (db.objectStoreNames.contains(LEGACY_ENTRIES)) {
          const cursorRequest = tx.objectStore(LEGACY_ENTRIES).openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            scoped.put({ ...cursor.value, scope: "offline", syncStatus: "local" });
            cursor.continue();
          };
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o armazenamento local."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Falha no armazenamento local."));
    tx.onabort = () => reject(tx.error ?? new Error("Operação local cancelada."));
  });
}

async function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Falha no armazenamento local."));
  });
}

export async function getLocalEntries(scope: string): Promise<StoredEntry[]> {
  const db = await openDatabase();
  try {
    const rows = await requestResult(db.transaction(ENTRIES, "readonly").objectStore(ENTRIES).index("scope").getAll(scope)) as StoredEntry[];
    return rows.sort((a, b) => b.entryDate.localeCompare(a.entryDate));
  } finally { db.close(); }
}

export async function saveLocalEntry(entry: Entry, scope: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(ENTRIES, "readwrite");
    tx.objectStore(ENTRIES).put({
      ...entry,
      scope,
      syncStatus: scope === "offline" ? "local" : "pending",
    } satisfies StoredEntry);
    await transactionDone(tx);
  } finally { db.close(); }
}

export async function getPendingEntries(scope: string): Promise<StoredEntry[]> {
  return (await getLocalEntries(scope)).filter((entry) => entry.syncStatus === "pending");
}

export async function markEntrySynced(entryDate: string, sent: Entry, scope: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(ENTRIES, "readwrite");
    const store = tx.objectStore(ENTRIES);
    const request = store.get([scope, entryDate]);
    request.onsuccess = () => {
      const current = request.result as StoredEntry | undefined;
      if (!current) return;
      const unchanged = current.reflectionNote === sent.reflectionNote &&
        JSON.stringify(current.dailyAnswers) === JSON.stringify(sent.dailyAnswers) &&
        JSON.stringify(current.resultadoWho5) === JSON.stringify(sent.resultadoWho5);
      if (unchanged) store.put({ ...current, syncStatus: "synced" });
    };
    await transactionDone(tx);
  } finally { db.close(); }
}

export async function mergeServerEntries(entries: Entry[], scope: string): Promise<void> {
  const pendingDates = new Set((await getLocalEntries(scope))
    .filter((entry) => entry.syncStatus === "pending")
    .map((entry) => entry.entryDate));
  const db = await openDatabase();
  try {
    const tx = db.transaction(ENTRIES, "readwrite");
    const store = tx.objectStore(ENTRIES);
    for (const entry of entries) {
      if (!pendingDates.has(entry.entryDate)) store.put({ ...entry, scope, syncStatus: "synced" } satisfies StoredEntry);
    }
    await transactionDone(tx);
  } finally { db.close(); }
}

async function clearScope(scope: string, clearPending: boolean): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([ENTRIES, META], "readwrite");
    const store = tx.objectStore(ENTRIES);
    const cursorRequest = store.index("scope").openCursor(IDBKeyRange.only(scope));
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      cursor.delete();
      cursor.continue();
    };
    const meta = tx.objectStore(META);
    const key = `clearPending:${scope}`;
    if (clearPending) meta.put({ key, value: true });
    else meta.delete(key);
    await transactionDone(tx);
  } finally { db.close(); }
}

export function markClearPending(scope: string): Promise<void> {
  return clearScope(scope, true);
}

export function clearLocalEntries(scope: string): Promise<void> {
  return clearScope(scope, false);
}

export async function hasClearPending(scope: string): Promise<boolean> {
  const db = await openDatabase();
  try {
    const row = await requestResult(db.transaction(META, "readonly").objectStore(META).get(`clearPending:${scope}`)) as { value?: boolean } | undefined;
    return row?.value === true;
  } finally { db.close(); }
}

export async function finishClear(scope: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(META, "readwrite");
    tx.objectStore(META).delete(`clearPending:${scope}`);
    await transactionDone(tx);
  } finally { db.close(); }
}
