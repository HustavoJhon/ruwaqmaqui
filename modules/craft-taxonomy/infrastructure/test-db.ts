// Utilidades de las pruebas de integración del módulo. Solo TEST_DATABASE_URL local y migrada
// (@ruwaqmaqui/db/testing); sin ella las pruebas se omiten en local y fallan en CI (ADR-0006 D8).
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";
import { drizzle } from "drizzle-orm/postgres-js";
import type { Database } from "./database";

export const testUrl = testDatabaseUrl();

export function openTestDb() {
  const client = createTestSql();
  return { db: drizzle(client) as Database, close: () => client.end() };
}

const ROLLBACK = new Error("rollback de la prueba");

/** Ejecuta `fn` en una transacción que siempre se revierte: la prueba no deja datos en la base. */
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

/** Slug único por ejecución, para no chocar con la semilla real si la base de pruebas ya la tiene. */
export const uniqueSlug = (base: string) => `${base}-${crypto.randomUUID().slice(0, 8)}`;
