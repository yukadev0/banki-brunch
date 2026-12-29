import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const require = createRequire(import.meta.url);
const wranglerBin = resolve(root, "node_modules/wrangler/bin/wrangler.js");
const viteBin = resolve(root, "node_modules/vite/bin/vite.js");
const reactRouterBin = resolve(
  dirname(require.resolve("@react-router/dev/package.json")),
  "bin.js",
);
const port = process.env.E2E_PORT ?? "5173";

function runNode(bin, args) {
  execFileSync(process.execPath, [bin, ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
}

// Playwright starts webServer BEFORE globalSetup and probes "/" for HTTP 2xx.
// Apply schema and base tags first so a fresh database serves the home page.
runNode(wranglerBin, ["d1", "migrations", "apply", "banki-brunch-db", "--local"]);
runNode(wranglerBin, [
  "d1",
  "execute",
  "banki-brunch-db",
  "--local",
  "--file=./drizzle/seed.sql",
]);

// Serve a production build via `vite preview` so E2E never races Vite's dev
// dependency optimizer (504 Outdated Optimize Dep during hydration).
runNode(reactRouterBin, ["build"]);

const child = spawn(process.execPath, [viteBin, "preview", "--port", port, "--strictPort"], {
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
