import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSayHelloTool } from "../../tools/say-hello/register-say-hello.js";

/** Add new tool registrars here — one entry per tool folder under `tools/`. */
const toolRegistrars = [registerSayHelloTool];

export function registerAllTools(server: McpServer): void {
  for (const register of toolRegistrars) {
    register(server);
  }
}
