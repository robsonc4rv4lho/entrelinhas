/**
 * Routes the existing Floot-style endpoint paths to the independent Supabase Edge Function.
 * The app bundle contains no service-role key; privileged database access stays server-side.
 */
const API_BASE =
  "https://qwzbzwxzczckkwgqyhzi.supabase.co/functions/v1/entrelinhas-api";

const nativeFetch = window.fetch.bind(window);

window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const source =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  if (source.startsWith("/_api/")) {
    const target = API_BASE + "/" + source.slice("/_api/".length);
    return nativeFetch(target, { ...init, credentials: "include" });
  }

  return nativeFetch(input, init);
}) as typeof window.fetch;

export {};
