import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import path from "node:path";
import * as schema from "./schema";

// Fallback resuelto contra la ubicación de este archivo (no contra process.cwd()):
// bajo Turborepo cada paquete ejecuta su script "dev" con cwd = su propia carpeta
// (p. ej. apps/api), no la raíz del repo como antes de T05/T06 — un valor relativo
// simple aquí volvería a apuntar a una ruta inexistente según quién lo invoque.
const DATABASE_URL = process.env.DATABASE_URL ?? path.join(import.meta.dir, "../../../data/sqlite.db");

const sqlite = new Database(DATABASE_URL);
sqlite.run("PRAGMA journal_mode = WAL");

export const db = drizzle(sqlite, { schema });
