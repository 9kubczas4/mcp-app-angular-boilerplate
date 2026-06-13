import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAllTools } from "./tool-registry.js";
import { registerUiResource } from "../../ui/register-ui-resource.js";

export function createMcpServer(publicBaseUrl: string): McpServer {
  const mcpServer = new McpServer(
    { name: "hello-world-mcp", version: "1.0.0" },
    { capabilities: {} },
  );

  registerAllTools(mcpServer);
  registerUiResource(mcpServer.server, publicBaseUrl);

  return mcpServer;
}
