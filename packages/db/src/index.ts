// T15 (ADR-0006 D4): conexión de runtime a PostgreSQL con postgres.js y drizzle-orm/postgres-js.
//
// - DATABASE_URL se valida con el esquema central de @ruwaqmaqui/config (T17): obligatoria, postgres:// o
//   postgresql:// y con host. Si no cumple, importar este módulo lanza un EnvError que nombra la variable
//   y nunca repite su valor (puede llevar la contraseña). Sin valor por defecto.
// - Un único cliente por proceso (este módulo es un singleton). postgres.js conecta de forma perezosa:
//   importar no abre conexiones; checkDatabaseConnection() las comprueba al arrancar.
// - closeDatabase() vacía el pool para un cierre limpio (señales del proceso, pruebas).
import { drizzle } from "drizzle-orm/postgres-js";
import { loadDatabaseEnv } from "@ruwaqmaqui/config";
import postgres from "postgres";
import * as schema from "../schema/identity";

const { DATABASE_URL } = loadDatabaseEnv();
const databaseUrl = new URL(DATABASE_URL);

export const client = postgres(DATABASE_URL, { connect_timeout: 10 });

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
