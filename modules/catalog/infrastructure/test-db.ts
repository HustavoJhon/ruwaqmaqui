// Utilidades de las pruebas de integración del módulo: TEST_DATABASE_URL local y migrada
// (@ruwaqmaqui/db/testing). Sin ella, las pruebas se omiten en local y fallan en CI.
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";
import { users } from "@ruwaqmaqui/db/schema/identity";
import { drizzle } from "drizzle-orm/postgres-js";
import type { Database } from "./database";

export const testUrl = testDatabaseUrl();

export function openTestDb() {
  const client = createTestSql();
  return { db: drizzle(client) as Database, close: () => client.end() };
}

const ROLLBACK = new Error("rollback de la prueba");

/** Ejecuta `fn` en una transacción que siempre se revierte: la prueba no deja datos. */
export async function inRollback<T>(db: Database, fn: (tx: Database) => Promise<T>): Promise<T> {
  let result: T | undefined;
  await db
    .transaction(async (tx) => {
      result = await fn(tx as unknown as Database);
      throw ROLLBACK;
    })
    .catch((error: unknown) => {
      if (error !== ROLLBACK) throw error;
    });
  return result as T;
}

/** Crea una cuenta (fila de users) para la prueba y devuelve su id. */
export async function createAccount(db: Database, tag: string): Promise<string> {
  const id = `cat-${tag}-${crypto.randomUUID()}`;
  await db.insert(users).values({ id, name: tag, email: `${id}@example.invalid` });
  return id;
}
