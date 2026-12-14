// Utilidades de prueba compartidas (ADR-0006 D8). Solo para tests: no lo importa el runtime.
//
// Las pruebas de integración usan TEST_DATABASE_URL, nunca DATABASE_URL. Sin ella se omiten;
// con una URL que no sea local (localhost, 127.0.0.1 o ::1) fallan antes de conectar.
import { postgresUrlCheck } from "@ruwaqmaqui/config";
import postgres from "postgres";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function testDatabaseUrl(): string | undefined {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return undefined;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error("TEST_DATABASE_URL no es una URL válida.");
  }
  const invalid = postgresUrlCheck("TEST_DATABASE_URL")(url); // misma regla que DATABASE_URL (T17)
  if (invalid) throw new Error(invalid);
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      "TEST_DATABASE_URL debe apuntar a una base de datos local y desechable (localhost).",
    );
  }
  return url;
}

/**
 * Cliente SQL directo para que las pruebas inspeccionen la base. Vuelve a validar la URL con
 * testDatabaseUrl(), así que solo conecta a TEST_DATABASE_URL local. Ciérralo con `.end()`.
 */
export function createTestSql() {
  const url = testDatabaseUrl();
  if (!url) throw new Error("createTestSql() requiere TEST_DATABASE_URL.");
  return postgres(url, { max: 2, onnotice: () => {} });
}
