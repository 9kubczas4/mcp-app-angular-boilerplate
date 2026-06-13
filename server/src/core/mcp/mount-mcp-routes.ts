/**
 * MCP streamable HTTP transport on POST /mcp:
 * - No session header + initialize request → stateful session (UUID registry).
 * - No session header + other request → stateless one-shot server per POST.
 * - Session header present → reuse the registered transport (GET/DELETE too).
 */
import { randomUUID } from "node:crypto";
import express, { type Application, type Request, type Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { createMcpServer } from "./create-mcp-server.js";

interface Session {
  transport: StreamableHTTPServerTransport;
}

const sessions = new Map<string, Session>();

function sessionIdFromRequest(req: Request): string | undefined {
  const header = req.headers["mcp-session-id"];
  return typeof header === "string" ? header : undefined;
}

function sendJsonRpcError(
  res: Response,
  status: number,
  message: string,
  id: unknown = null,
): void {
  if (res.headersSent) {
    return;
  }
  res.status(status).json({
    jsonrpc: "2.0",
    error: { code: -32000, message },
    id,
  });
}

async function handleStatelessRequest(
  req: Request,
  res: Response,
  publicBaseUrl: string,
): Promise<void> {
  const mcpServer = createMcpServer(publicBaseUrl);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    void transport.close();
    void mcpServer.close();
  });

  await mcpServer.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

async function handleStatefulInitialize(
  req: Request,
  res: Response,
  publicBaseUrl: string,
): Promise<void> {
  const mcpServer = createMcpServer(publicBaseUrl);
  let transport!: StreamableHTTPServerTransport;

  transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
    onsessioninitialized: (sessionId) => {
      sessions.set(sessionId, { transport });
    },
  });

  transport.onclose = () => {
    const sessionId = transport.sessionId;
    if (sessionId) {
      sessions.delete(sessionId);
    }
    void mcpServer.close();
  };

  await mcpServer.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

async function handleMcpPost(
  req: Request,
  res: Response,
  publicBaseUrl: string,
): Promise<void> {
  const sessionId = sessionIdFromRequest(req);

  if (sessionId) {
    const session = sessions.get(sessionId);
    if (!session) {
      sendJsonRpcError(res, 404, "Session not found", req.body?.id);
      return;
    }
    await session.transport.handleRequest(req, res, req.body);
    return;
  }

  if (isInitializeRequest(req.body)) {
    await handleStatefulInitialize(req, res, publicBaseUrl);
    return;
  }

  await handleStatelessRequest(req, res, publicBaseUrl);
}

async function handleMcpSessionRequest(
  req: Request,
  res: Response,
): Promise<void> {
  const sessionId = sessionIdFromRequest(req);
  if (!sessionId) {
    sendJsonRpcError(res, 400, "Bad Request: No valid session ID provided");
    return;
  }

  const session = sessions.get(sessionId);
  if (!session) {
    sendJsonRpcError(res, 404, "Session not found");
    return;
  }

  await session.transport.handleRequest(req, res, req.body);
}

export function mountMcp(app: Application, publicBaseUrl: string): void {
  app.post("/mcp", express.json(), (req, res) => {
    handleMcpPost(req, res, publicBaseUrl).catch(() => {
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Internal error" },
          id: null,
        });
      }
    });
  });

  app.get("/mcp", (req, res) => {
    handleMcpSessionRequest(req, res).catch(() => {
      if (!res.headersSent) {
        res.status(500).end();
      }
    });
  });

  app.delete("/mcp", (req, res) => {
    handleMcpSessionRequest(req, res).catch(() => {
      if (!res.headersSent) {
        res.status(500).end();
      }
    });
  });
}
