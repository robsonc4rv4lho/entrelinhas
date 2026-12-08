/**
 * Web: same-origin Pages Function keeps the session cookie first-party.
 * APK and local development: call the Supabase Edge Function directly.
 */
const API_BASE =
  "https://qwzbzwxzczckkwgqyhzi.supabase.co/functions/v1/entrelinhas-api";

const nativeFetch = window.fetch.bind(window);
const directApi = window.location.protocol === "capacitor:" ||
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const source =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  if (!source.startsWith("/_api/")) return nativeFetch(input, init);

  const path = source.slice("/_api/".length);
  const target = directApi ? `${API_BASE}/${path}` : input;
  return nativeFetch(target, { ...init, credentials: "include" });
}) as typeof window.fetch;

export {};
