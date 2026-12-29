/**
 * Deploy to Vercel without the key ever appearing in a command line I write.
 *
 *   node scripts/deploy-vercel.mjs              # temporary, claimable later
 *   node scripts/deploy-vercel.mjs --prod       # production, needs a login
 *
 * Vercel takes run-time variables as `--env KEY=VALUE`, which would put the
 * Sarvam key straight into a shell command and from there into a transcript or
 * a shell history file. So the value is read from .env.local here and spliced
 * into the child's argv instead. Nothing prints it, and it is never committed.
 *
 * It is still briefly visible in `ps` on this machine while the CLI runs, which
 * is a local exposure on the owner's own machine and the narrowest option the
 * CLI allows. Rotate the key if that matters to you.
 */

import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");

/** One named variable out of .env.local, or "" if it is not in there. */
function fromEnvFile(name) {
  let text;
  try {
    text = readFileSync(join(ROOT, ".env.local"), "utf8");
  } catch {
    return "";
  }
  const m = text.match(new RegExp(`^${name}=(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
}

const key = fromEnvFile("SARVAM_API_KEY");
if (!key) {
  console.error("SARVAM_API_KEY is empty in .env.local — nothing to deploy with.");
  process.exit(1);
}
console.log(`read SARVAM_API_KEY from .env.local (${key.length} characters) — not printing it`);

/**
 * A Vercel token, if there is one.
 *
 * Deploying needs an account: Vercel refuses even a temporary deployment
 * without one, and says so plainly — somebody has to approve it in a browser.
 * So either `vercel login` has been run on this machine, or a token is sitting
 * in .env.local, and this picks up the second case. Same handling as the Sarvam
 * key: read from the file, never printed, never committed.
 */
const token = process.env.VERCEL_TOKEN ?? fromEnvFile("VERCEL_TOKEN");
if (token) console.log(`read VERCEL_TOKEN (${token.length} characters) — not printing it`);

const prod = process.argv.includes("--prod");

const args = [
  "deploy",
  // --temporary makes a deployment to claim into an account later. With a token
  // there is already an account, so deploy to it properly.
  ...(prod || token ? ["--prod"] : ["--temporary"]),
  "--yes",
  ...(token ? ["--token", token] : []),
  // Both build-time and run-time: the route handlers read it at run time, but a
  // missing variable at build time is a confusing way to find that out.
  "--env",
  `SARVAM_API_KEY=${key}`,
  "--build-env",
  `SARVAM_API_KEY=${key}`,
];

const shown = args.map((a, i) => {
  if (a.startsWith("SARVAM_API_KEY=")) return "SARVAM_API_KEY=***";
  if (args[i - 1] === "--token") return "***";
  return a;
});
console.log(`running: vercel ${shown.join(" ")}`);

const child = spawn("npx", ["--yes", "vercel", ...args], {
  cwd: ROOT,
  stdio: "inherit",
  shell: false,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
