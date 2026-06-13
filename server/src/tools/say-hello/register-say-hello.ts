import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { MAIN_URI } from "../../ui/ui.constants.js";
import { inputSchema, outputSchema } from "./say-hello.schemas.js";

/**
 * Registers the single `say_hello` tool. The `_meta.ui.resourceUri` tells the
 * MCP host to open the Hello World UI when this tool is called.
 */
export function registerSayHelloTool(server: McpServer): void {
  server.registerTool(
    "say_hello",
    {
      description: "Returns a friendly greeting and opens the Hello World MCP App.",
      inputSchema,
      outputSchema,
      _meta: { ui: { resourceUri: MAIN_URI } },
    },
    async (args) => {
      const name = (args.name ?? "World").trim() || "World";
      const greeting = `Hello, ${name}!`;
      const structuredContent = {
        greeting,
        timestamp: new Date().toISOString(),
      };

      return {
        content: [{ type: "text", text: greeting }],
        structuredContent,
      };
    },
  );
}
