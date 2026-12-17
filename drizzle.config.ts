import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Match Next.js: existing environment variables take precedence over local files.
config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required. Set it in .env.local or the environment.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL },
});
