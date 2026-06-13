import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  mcpConnectDomains,
  mcpResourceDomains,
} from "../core/infrastructure/public-base-url.js";
import { injectMcpServerMeta, rewriteMcpHtmlAssetUrls } from "./ui-html.js";
import { mimeForExt } from "./mime-for-extension.js";
import {
  ASSETS_URI_PREFIX,
  MAIN_URI,
  MCP_APP_MIME_TYPE,
} from "./ui.constants.js";
import { DEFAULT_UI_DIST_DIR } from "./ui-dist-dir.js";

interface UiResource {
  uri: string;
  name: string;
  mimeType: string;
}

/**
 * Registers the Angular build as an MCP App resource at `ui://hello-world/app`.
 * The host opens this in an iframe when a tool with the matching
 * `_meta.ui.resourceUri` is invoked.
 */
export function registerUiResource(
  mcpServer: McpServer["server"],
  publicBaseUrl: string,
  uiDistDir: string = DEFAULT_UI_DIST_DIR,
): void {
  const indexPath = join(uiDistDir, "index.html");
  const uiBuilt = existsSync(indexPath);

  if (!uiBuilt) {
    console.warn(
      `[ui] WARNING: UI not built — ${indexPath} does not exist. ` +
        "Registering a placeholder. Run `npm run build -w ui` to enable the UI.",
    );
  }

  const assetsDir = join(uiDistDir, "assets");
  const assetFiles: string[] =
    uiBuilt && existsSync(assetsDir) ? readdirSync(assetsDir) : [];

  const mainResource: UiResource = {
    uri: MAIN_URI,
    name: "Hello World UI",
    mimeType: MCP_APP_MIME_TYPE,
  };

  const assetResources: UiResource[] = assetFiles.map((file) => ({
    uri: `${ASSETS_URI_PREFIX}${file}`,
    name: file,
    mimeType: mimeForExt(extname(file)),
  }));

  const allResources: UiResource[] = [mainResource, ...assetResources];

  const uiMeta = {
    ui: {
      csp: {
        connectDomains: mcpConnectDomains(publicBaseUrl),
        resourceDomains: mcpResourceDomains(publicBaseUrl),
      },
      prefersBorder: true,
    },
  };

  mcpServer.registerCapabilities({ resources: {} });

  mcpServer.setRequestHandler(ListResourcesRequestSchema, () => ({
    resources: allResources.map((r) => ({
      uri: r.uri,
      name: r.name,
      mimeType: r.mimeType,
      ...(r.uri === MAIN_URI ? { _meta: uiMeta } : {}),
    })),
  }));

  mcpServer.setRequestHandler(ReadResourceRequestSchema, (request) => {
    const { uri } = request.params;

    if (uri === MAIN_URI) {
      if (!uiBuilt) {
        return {
          contents: [
            {
              uri: MAIN_URI,
              mimeType: MCP_APP_MIME_TYPE,
              text: "<!DOCTYPE html><html><body><h1>UI not built</h1><p>Run npm run build.</p></body></html>",
              _meta: uiMeta,
            },
          ],
        };
      }

      const html = injectMcpServerMeta(
        rewriteMcpHtmlAssetUrls(readFileSync(indexPath, "utf-8"), publicBaseUrl),
        publicBaseUrl,
      );
      return {
        contents: [
          {
            uri: MAIN_URI,
            mimeType: MCP_APP_MIME_TYPE,
            text: html,
            _meta: uiMeta,
          },
        ],
      };
    }

    if (uri.startsWith(ASSETS_URI_PREFIX)) {
      const fileName = uri.slice(ASSETS_URI_PREFIX.length);
      if (fileName.includes("/") || fileName.includes("..")) {
        throw new Error(`Resource not found: ${uri}`);
      }

      const filePath = join(assetsDir, fileName);
      if (!existsSync(filePath)) {
        throw new Error(`Resource not found: ${uri}`);
      }

      const mime = mimeForExt(extname(fileName));
      const isText =
        mime === "application/javascript" || mime === "text/css";

      if (isText) {
        return {
          contents: [{ uri, mimeType: mime, text: readFileSync(filePath, "utf-8") }],
        };
      }

      const blob = readFileSync(filePath).toString("base64");
      return { contents: [{ uri, mimeType: mime, blob }] };
    }

    throw new Error(`Resource not found: ${uri}`);
  });
}
