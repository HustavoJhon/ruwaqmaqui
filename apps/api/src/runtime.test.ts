import { describe, expect, test } from "bun:test";
import { createLogger, type LogRecord } from "./logger";
import { FATAL_MESSAGES, installFatalHandlers, type ProcessLike } from "./runtime";

function fakeProcess() {
  const listeners = new Map<string, (err: unknown) => void>();
  const exits: number[] = [];
  const proc: ProcessLike = {
    on: (event, listener) => listeners.set(event, listener),
    exit: (code) => {
      exits.push(code);
    },
  };
  return { proc, listeners, exits };
}

function capture() {
  const records: LogRecord[] = [];
  const logger = createLogger((_, line) => records.push(JSON.parse(line)));
  return { logger, records };
}

describe("errores fatales del proceso", () => {
  test.each(["uncaughtException", "unhandledRejection"] as const)(
    "%s: un único registro fatal con el error y salida con código 1",
    (event) => {
      const { proc, listeners, exits } = fakeProcess();
      const { logger, records } = capture();
      installFatalHandlers(logger, proc);
      listeners.get(event)!(new RangeError("fuera de rango"));
      expect(exits).toEqual([1]);
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        level: "fatal",
        msg: FATAL_MESSAGES[event],
        event,
        err: { type: "RangeError", message: "fuera de rango", stack: expect.any(String) },
      });
    },
  );

  test("un segundo error mientras el proceso termina no duplica el registro", () => {
    const { proc, listeners, exits } = fakeProcess();
    const { logger, records } = capture();
    installFatalHandlers(logger, proc);
    listeners.get("uncaughtException")!(new Error("primero"));
    listeners.get("unhandledRejection")!(new Error("segundo"));
    expect(records).toHaveLength(1);
    expect(records[0]!.err?.message).toBe("primero");
    expect(exits).toEqual([1]);
  });
});
