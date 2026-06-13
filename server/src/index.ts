import { createServer } from "node:http";
import { loadServerEnv } from "./core/config/server-env.js";
import { createApp } from "./core/http/create-app.js";

const env = loadServerEnv();
const app = createApp({ publicBaseUrl: env.publicBaseUrl });
const server = createServer(app);

process.once("SIGTERM", () => {
  server.close(() => process.exit(0));
});

server.listen(env.port, () => {
  console.log(`[server] Listening on ${env.publicBaseUrl}`);
  console.log(`[server] MCP endpoint: ${env.publicBaseUrl}/mcp`);
});
