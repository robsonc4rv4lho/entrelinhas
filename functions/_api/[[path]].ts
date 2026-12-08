const API_BASE =
  "https://qwzbzwxzczckkwgqyhzi.supabase.co/functions/v1/entrelinhas-api";

export const onRequest = async ({
  request,
  params,
}: {
  request: Request;
  params: Record<string, string | string[] | undefined>;
}) => {
  const incoming = new URL(request.url);
  const rawPath = params.path;
  const path = Array.isArray(rawPath) ? rawPath.join("/") : rawPath ?? "";
  if (!path || !path.split("/").every((part) => /^[a-zA-Z0-9_-]+$/.test(part))) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("origin");
  headers.delete("referer");
  headers.delete("content-length");
  headers.delete("accept-encoding");

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(
    new Request(`${API_BASE}/${path}${incoming.search}`, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
    }),
  );

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("access-control-allow-origin");
  responseHeaders.delete("access-control-allow-credentials");
  responseHeaders.delete("access-control-expose-headers");
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
};
