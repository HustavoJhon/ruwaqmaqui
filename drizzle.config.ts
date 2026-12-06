import { defineConfig } from "drizzle-kit";

// T12 (ADR-0006 D1/D3): PostgreSQL. drizzle-kit usa el literal "postgresql".
// Sin fallback a SQLite: la URL solo sale de DATABASE_URL. `generate` no la necesita; `migrate`, `push` y `studio`
// fallan explícitamente si falta. Nunca apuntar a una base de datos real desde pruebas.
const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: "./packages/db/schema/identity.ts",
  out: "./packages/db/migrations",
  dialect: "postgresql",
  ...(url ? { dbCredentials: { url } } : {}),
});
