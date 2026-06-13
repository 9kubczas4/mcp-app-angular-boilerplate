import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { Router, type Request, type Response } from "express";
import { mimeForExt } from "./mime-for-extension.js";
import { DEFAULT_UI_DIST_DIR } from "./ui-dist-dir.js";

/**
 * HTTP fallback for serving the UI: some MCP hosts load the HTML from the
 * resource but fetch JS/asset files over HTTP from `/ui/...`.
 */
export function createUiHttpHandler(
  uiDistDir: string = DEFAULT_UI_DIST_DIR,
): Router {
  const router = Router();
  const indexPath = join(uiDistDir, "index.html");
  const assetsDir = join(uiDistDir, "assets");

  router.get("/", (_req: Request, res: Response): void => {
    if (!existsSync(indexPath)) {
      res.status(503).json({ error: "UI not built" });
      return;
    }
    res.setHeader("Content-Type", "text/html");
    res.status(200).send(readFileSync(indexPath, "utf-8"));
  });

  router.get("/:file", (req: Request, res: Response): void => {
    const { file } = req.params as { file: string };
    if (!file.endsWith(".js") || file.includes("/") || file.includes("..")) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const filePath = join(uiDistDir, file);
    if (!existsSync(filePath)) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.setHeader("Content-Type", "application/javascript");
    res.status(200).send(readFileSync(filePath));
  });

  router.get("/assets/:file", (req: Request, res: Response): void => {
    const { file } = req.params as { file: string };
    if (file.includes("/") || file.includes("..")) {
      res.status(400).json({ error: "Invalid filename" });
      return;
    }
    const filePath = join(assetsDir, file);
    if (!existsSync(filePath)) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.setHeader("Content-Type", mimeForExt(extname(file)));
    res.status(200).send(readFileSync(filePath));
  });

  return router;
}
