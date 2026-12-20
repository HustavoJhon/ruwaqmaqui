import { defineConfig } from "drizzle-kit";
import { postgresUrlCheck } from "./packages/config/index.ts";

// T12 (ADR-0006 D1/D3): PostgreSQL. drizzle-kit usa el literal "postgresql".
// Sin fallback a SQLite: la URL solo sale de DATABASE_URL. `generate` no la necesita; `migrate`, `push` y `studio`
// fallan explícitamente si falta. Nunca apuntar a una base de datos real desde pruebas.
// T18: si DATABASE_URL está definida, se valida con la misma regla que el runtime (T17) antes de que drizzle-kit
// la use. Así, una URL mal formada no llega a drizzle-kit, que la imprimiría completa (con la contraseña) en el
// stack, y `mysql://` no se acepta (postgres.js conectaría igualmente). El mensaje nunca incluye el valor.
const url = process.env.DATABASE_URL;
const problem = url ? postgresUrlCheck("DATABASE_URL")(url) : undefined;
if (problem) throw new Error(problem);

export default defineConfig({
  schema: [
    "./packages/db/schema/identity.ts",
    "./packages/db/schema/craft-taxonomy.ts",
    "./packages/db/schema/artisan-identity.ts",
    "./packages/db/schema/catalog.ts",
  ],
  out: "./packages/db/migrations",
  dialect: "postgresql",
  ...(url ? { dbCredentials: { url } } : {}),
});
