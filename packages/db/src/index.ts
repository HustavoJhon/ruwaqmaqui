// T15 (ADR-0006 D4): conexión de runtime a PostgreSQL con postgres.js y drizzle-orm/postgres-js.
//
// - La URL sale solo de DATABASE_URL. Sin fallback: si falta o no es postgres://, importar este módulo
//   lanza un error que nombra la variable (y nunca la repite, porque puede llevar la contraseña).
// - Un único cliente por proceso (este módulo es un singleton). postgres.js conecta de forma perezosa:
//   importar no abre conexiones; checkDatabaseConnection() las comprueba al arrancar.
// - closeDatabase() vacía el pool para un cierre limpio (señales del proceso, pruebas).
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../schema/identity";

function readDatabaseUrl(): URL {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error(
      "Falta DATABASE_URL: define la URL de PostgreSQL (postgres://usuario:contraseña@host:puerto/base). " +
        "Para desarrollo local, ver compose.dev.yml y docs/implementation/RUNBOOKS/migrations.md.",
    );
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(
      "DATABASE_URL no es una URL válida: se espera postgres://usuario:contraseña@host:puerto/base.",
    );
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error(
      `DATABASE_URL debe usar postgres:// o postgresql:// (recibido: ${url.protocol}//).`,
    );
  }
  return url;
}

const databaseUrl = readDatabaseUrl();

export const client = postgres(databaseUrl.href, { connect_timeout: 10 });

export const db = drizzle(client, { schema });

/** Ejecuta `select 1`. Si falla, el error indica host, puerto y base, nunca usuario ni contraseña. */
export async function checkDatabaseConnection(): Promise<void> {
  try {
    await client`select 1`;
  } catch (error) {
    const target = `${databaseUrl.hostname}:${databaseUrl.port || "5432"}${databaseUrl.pathname}`;
    const code = (error as { code?: string }).code;
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `No se pudo conectar a PostgreSQL (${target}): ${code ? `${code} ` : ""}${reason}`,
      {
        cause: error,
      },
    );
  }
}

/** Cierra el pool. Las consultas en curso disponen de `timeoutSeconds` antes de cortarse. */
export function closeDatabase(timeoutSeconds = 5): Promise<void> {
  return client.end({ timeout: timeoutSeconds });
}
