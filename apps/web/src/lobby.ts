export type JoinUrlResult =
  { ok: true; url: string; isLoopback: boolean } | { ok: false; error: string };

export function createJoinUrl(
  code: string,
  currentOrigin: string,
  configuredOrigin?: string,
): JoinUrlResult {
  const requestedOrigin = configuredOrigin?.trim() || currentOrigin;
  let origin: URL;
  try {
    origin = new URL(requestedOrigin);
  } catch {
    return { ok: false, error: "VITE_PUBLIC_WEB_URL debe ser una URL válida." };
  }

  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    return {
      ok: false,
      error: "VITE_PUBLIC_WEB_URL debe contener solo un origen HTTP o HTTPS.",
    };
  }

  origin.pathname = "/join";
  origin.searchParams.set("code", code);
  const hostname = origin.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const isLoopback =
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "::1" ||
    /^127(?:\.\d{1,3}){3}$/.test(hostname);

  return { ok: true, url: origin.toString(), isLoopback };
}
