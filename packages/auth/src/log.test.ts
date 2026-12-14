// T24: los registros de Better Auth nunca reenvían el SQL ni sus parámetros.
import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { AUTH_QUERY_LOG_MESSAGE, authLog, sanitizeAuthLogMessage, setAuthLogSink } from "./log";

const DRIZZLE_MESSAGE =
  'Failed query: select "id" from "sessions" where "sessions"."token" = $1\nparams: tokenSecreto123';

afterEach(() => setAuthLogSink(undefined));

describe("sanitizeAuthLogMessage", () => {
  test("sustituye el mensaje de un error de consulta (DrizzleQueryError)", () => {
    expect(sanitizeAuthLogMessage(DRIZZLE_MESSAGE)).toBe(AUTH_QUERY_LOG_MESSAGE);
  });

  test("conserva los mensajes normales", () => {
    expect(sanitizeAuthLogMessage("Invalid password")).toBe("Invalid password");
    expect(sanitizeAuthLogMessage("INTERNAL_SERVER_ERROR")).toBe("INTERNAL_SERVER_ERROR");
  });
});

describe("authLog", () => {
  test("entrega al destino configurado nivel, mensaje saneado y argumentos", () => {
    const calls: unknown[][] = [];
    setAuthLogSink((...call) => calls.push(call));
    const err = new Error("x");
    authLog("error", DRIZZLE_MESSAGE, err);
    expect(calls).toEqual([["error", AUTH_QUERY_LOG_MESSAGE, [err]]]);
  });

  test("sin destino, escribe en stderr solo nivel y mensaje saneado, nunca los argumentos", () => {
    const write = spyOn(process.stderr, "write").mockImplementation(() => true);
    try {
      authLog("error", DRIZZLE_MESSAGE, new Error("tokenSecreto123"));
      authLog("warn", "Invalid password");
      expect(write.mock.calls).toEqual([
        [`ERROR [Better Auth]: ${AUTH_QUERY_LOG_MESSAGE}\n`],
        ["WARN [Better Auth]: Invalid password\n"],
      ]);
    } finally {
      write.mockRestore();
    }
  });
});
