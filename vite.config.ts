import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "AI_");
  // Workers AI has no local simulator and always proxies to Cloudflare, which
  // requires Wrangler login or CLOUDFLARE_API_TOKEN. Keep it enabled for local
  // `pnpm dev`, but off in CI and E2E (or via AI_REMOTE_BINDINGS=false in .env).
  const remoteBindings =
    (process.env.AI_REMOTE_BINDINGS ?? env.AI_REMOTE_BINDINGS) !== "false" &&
    !process.env.CI;

  return {
    plugins: [
      cloudflare({ viteEnvironment: { name: "ssr" }, remoteBindings }),
      tailwindcss(),
      reactRouter(),
      tsconfigPaths(),
    ],
  };
});
