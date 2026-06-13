import { preferredPublicBaseUrl } from "../core/infrastructure/public-base-url.js";

/**
 * Rewrites relative script/href URLs in the UI HTML so an MCP host iframe can
 * load any leftover assets over HTTP from `/ui/...`.
 */
export function rewriteMcpHtmlAssetUrls(
  html: string,
  publicBaseUrl: string,
): string {
  const uiBase = `${publicBaseUrl.replace(/\/$/, "")}/ui`;
  return html.replace(
    /\b(src|href)="(?!https?:|\/\/|data:|#|ui:\/\/)([^"]+)"/gi,
    (_match, attr: string, ref: string) => {
      const path = ref.replace(/^\.\//, "");
      return `${attr}="${uiBase}/${path}"`;
    },
  );
}

/** Injects the MCP server URL so the UI iframe can call tools over HTTP. */
export function injectMcpServerMeta(
  html: string,
  publicBaseUrl: string,
): string {
  if (html.includes('<meta name="mcp-server-url"')) {
    return html;
  }
  const mcpUrl = `${preferredPublicBaseUrl(publicBaseUrl)}/mcp`;
  return html.replace(
    "<head>",
    `<head><meta name="mcp-server-url" content="${mcpUrl}">`,
  );
}
