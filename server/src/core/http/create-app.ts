import express, { type Application, type Request, type Response } from "express";
import { mountMcp } from "../mcp/mount-mcp-routes.js";
import { createUiHttpHandler } from "../../ui/ui-http-router.js";
import { localDevCors } from "./local-dev-cors.js";

export function createApp({
  publicBaseUrl,
}: {
  publicBaseUrl: string;
}): Application {
  const app = express();

  app.use("/mcp", localDevCors);

  mountMcp(app, publicBaseUrl);

  app.use("/ui", createUiHttpHandler());

  app.get("/healthz", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  return app;
}
