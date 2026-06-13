import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Resolves the inlined UI dist directory (the folder that contains index.html).
 * Compiled location is `server/dist/ui/ui-dist-dir.js`, so the workspace root
 * is three levels up.
 */
function resolveDefaultUiDistDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(here, "..", "..", "..");
  const candidates = [join(repoRoot, "ui", "dist", "ui-inlined"), join(repoRoot, "ui")];
  for (const dir of candidates) {
    if (existsSync(join(dir, "index.html"))) {
      return dir;
    }
  }
  return candidates[0]!;
}

export const DEFAULT_UI_DIST_DIR = resolveDefaultUiDistDir();
