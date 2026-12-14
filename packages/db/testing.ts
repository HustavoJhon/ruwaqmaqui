// Utilidades de prueba compartidas (ADR-0006 D8). Solo para tests: no lo importa el runtime.
//
// Las pruebas de integración usan TEST_DATABASE_URL, nunca DATABASE_URL. Sin ella se omiten en local;
// en CI (variable CI definida y distinta de "false"/"0") faltar es un error: así no se omiten en
// silencio (ADR-0006 D8, T20). Con una URL que no sea local (localhost, 127.0.0.1 o ::1) fallan
// antes de conectar.
import { postgresUrlCheck } from "@ruwaqmaqui/config";
import postgres from "postgres";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Convención de los proveedores de CI (GitHub Actions define CI=true). */
export function isCi(): boolean {
  const value = process.env.CI?.trim().toLowerCase();
  return value !== undefined && value !== "" && value !== "false" && value !== "0";
}

export function testDatabaseUrl(): string | undefined {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    if (isCi()) {
      throw new Error(
        "TEST_DATABASE_URL es obligatoria en CI (ADR-0006 D8): las pruebas de integración no se omiten. " +
          "Define una PostgreSQL local, desechable y migrada (ver docs/implementation/RUNBOOKS/migrations.md).",
      );
    }
    return undefined;
  }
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
