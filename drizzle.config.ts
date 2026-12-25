import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./app/db/schemas/*.ts",
  out: "./drizzle/migrations",
});
