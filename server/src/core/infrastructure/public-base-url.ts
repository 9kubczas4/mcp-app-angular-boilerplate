/** CSP connect-src must allow both localhost and 127.0.0.1 (hosts may use either). */
export function mcpConnectDomains(publicBaseUrl: string): string[] {
  const base = publicBaseUrl.replace(/\/$/, "");
  const domains = new Set<string>([base]);
  try {
    const url = new URL(base);
    const port = url.port ? `:${url.port}` : "";
    if (url.hostname === "localhost") {
      domains.add(`${url.protocol}//127.0.0.1${port}`);
    } else if (url.hostname === "127.0.0.1") {
      domains.add(`${url.protocol}//localhost${port}`);
    }
  } catch {
    // ignore invalid base URL
  }
  return [...domains];
}

/** Prefer 127.0.0.1 when available — matches typical MCP host config. */
export function preferredPublicBaseUrl(publicBaseUrl: string): string {
  const domains = mcpConnectDomains(publicBaseUrl);
  return domains.find((d) => d.includes("127.0.0.1")) ?? domains[0]!;
}

export function mcpResourceDomains(publicBaseUrl: string): string[] {
  return [
    ...mcpConnectDomains(publicBaseUrl),
    "https://fonts.googleapis.com",
    "https://fonts.gstatic.com",
  ];
}
