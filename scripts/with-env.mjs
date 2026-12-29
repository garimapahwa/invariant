/**
 * Run a command with the repo-root .env.local loaded.
 *
 *   node scripts/with-env.mjs next start -p 3100
 *
 * The key lives in one file, at the root, and nothing copies it: Next only
 * reads .env.local from the app directory it is started in, so without this the
 * server comes up fine and then 502s on every Sarvam call — which is a slow and
 * confusing way to discover a missing variable.
 *
 * Nothing here prints a value. On Vercel there is no .env.local at all and the
 * variables come from the project settings, so this is a local convenience and
 * never part of the deployed path.
 */

import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ENV_FILE = join(HERE, "../.env.local");

let loaded = 0;
try {
  for (const line of readFileSync(ENV_FILE, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    // Strip one layer of surrounding quotes, which .env files often carry.
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    // A variable already in the environment wins, so a one-off override works.
    if (process.env[name] === undefined) {
      process.env[name] = value;
      loaded++;
    }
  }
  console.log(`with-env: loaded ${loaded} variable${loaded === 1 ? "" : "s"} from .env.local`);
} catch {
  console.log("with-env: no .env.local at the repo root — carrying on with the environment as-is");
}

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("usage: node scripts/with-env.mjs <command> [args...]");
  process.exit(2);
}

const child = spawn(command, args, { stdio: "inherit", shell: false });
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
