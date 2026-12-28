import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const require = createRequire(import.meta.url);
const wranglerBin = resolve(root, "node_modules/wrangler/bin/wrangler.js");
const reactRouterBin = resolve(
  dirname(require.resolve("@react-router/dev/package.json")),
  "bin.js",
);

function runWrangler(args) {
  execFileSync(process.execPath, [wranglerBin, ...args], {
    cwd: root,
    stdio: "inherit",
  });
}

// Playwright starts webServer BEFORE globalSetup and probes "/" for HTTP 2xx.
// Apply schema and base tags first so a fresh CI database serves the home page.
runWrangler(["d1", "migrations", "apply", "banki-brunch-db", "--local"]);
runWrangler([
  "d1",
  "execute",
  "banki-brunch-db",
  "--local",
  "--file=./drizzle/seed.sql",
]);

const child = spawn(process.execPath, [reactRouterBin, "dev", "--port", "5173"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
