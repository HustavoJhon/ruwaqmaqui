// T22: logger estructurado de apps/api. Cada registro es una línea JSON con campos fijos
// (`level`, `time`, `msg`) seguidos del contexto. Solo se registran valores primitivos y, para
// errores y peticiones, campos explícitamente permitidos: nunca objetos completos de petición,
// cabeceras o configuración. Antes de escribir se ocultan los valores sensibles del entorno, las
// credenciales de cualquier URL y los campos con nombre sensible.
//
// No depende de ./env: tiene que poder registrar un error de configuración (ver ./runtime.ts).
import { writeSync } from "node:fs";

export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

type Primitive = string | number | boolean | null;

/** Contexto HTTP permitido: nada de cabeceras, cookies, query ni cuerpo. */
export interface RequestContext {
  method: string;
  path: string;
}

export interface LogContext {
  err?: unknown;
  req?: RequestContext;
  [field: string]: Primitive | undefined | unknown;
}

export interface SerializedError {
  type: string;
  message: string;
  stack?: string;
  code?: string | number;
  cause?: SerializedError;
}

export interface LogRecord {
  level: LogLevel;
  time: string;
  msg: string;
  err?: SerializedError;
  req?: RequestContext;
  [field: string]: unknown;
}

/** Escribe una línea ya terminada en `\n` en el descriptor indicado (1 = stdout, 2 = stderr). */
export type LogWriter = (fd: 1 | 2, line: string) => void;

export interface Logger {
  debug(msg: string, ctx?: LogContext): void;
  info(msg: string, ctx?: LogContext): void;
  warn(msg: string, ctx?: LogContext): void;
  error(msg: string, ctx?: LogContext): void;
  fatal(msg: string, ctx?: LogContext): void;
}

export const REDACTED = "[REDACTED]";
const OMITTED = "[omitido]";
const MAX_CAUSE_DEPTH = 3;

const SENSITIVE_ENV = ["DATABASE_URL", "TEST_DATABASE_URL", "BETTER_AUTH_SECRET"] as const;
// Valores más cortos no se buscan en el texto: ocultarlos rompería mensajes sin proteger nada.
const MIN_SECRET_LENGTH = 6;
const SENSITIVE_KEY =
  /pass(word)?|secret|token|cookie|authorization|api[-_]?key|credential|database[-_]?url/i;
const URL_CREDENTIALS = /\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/gi;

/** Valores sensibles del entorno actual, incluidas las partes de las URLs de base de datos. */
function sensitiveValues(): string[] {
  const values = new Set<string>();
  for (const name of SENSITIVE_ENV) {
    const value = process.env[name];
    if (!value) continue;
    values.add(value);
    if (name === "BETTER_AUTH_SECRET") continue;
    try {
      const url = new URL(value);
      if (url.password) {
        values.add(url.password);
        values.add(decodeURIComponent(url.password));
      }
    } catch {
      // Una URL inválida ya se ha añadido completa.
    }
  }
  return [...values]
    .filter((v) => v.length >= MIN_SECRET_LENGTH)
    .sort((a, b) => b.length - a.length);
}

/** Oculta credenciales de URLs y cualquier aparición de los valores sensibles indicados. */
export function redact(text: string, secrets: readonly string[] = sensitiveValues()): string {
  let out = text;
  for (const secret of secrets) out = out.split(secret).join(REDACTED);
  return out.replace(URL_CREDENTIALS, "$1***@");
}

export const QUERY_ERROR_MESSAGE = "Consulta SQL fallida (consulta y parámetros omitidos)";

/** Errores que llevan la consulta SQL adjunta: DrizzleQueryError (`query`, `params`) y similares. */
function carriesQuery(error: Error): boolean {
  const fields = error as { query?: unknown; params?: unknown; parameters?: unknown };
  return (
    typeof fields.query === "string" ||
    fields.params !== undefined ||
    fields.parameters !== undefined
  );
}

/** Serializa un valor lanzado con campos permitidos: tipo, mensaje, stack, código y causa. */
export function serializeError(value: unknown, depth = 0): SerializedError {
  if (!(value instanceof Error)) {
    const type = value === null ? "null" : typeof value;
    const primitive = value === null || (typeof value !== "object" && typeof value !== "function");
    return {
      type,
      message: primitive ? String(value) : "[valor lanzado que no es un Error]",
    };
  }
  const out: SerializedError = {
    type: value.name || value.constructor.name,
    message: value.message,
  };
  if (carriesQuery(value)) {
    // T24: el mensaje y el stack de un error de consulta (p. ej. DrizzleQueryError) contienen el SQL
    // y sus parámetros: tokens de sesión, emails o hashes. Se registran tipo, código y causa.
    out.message = QUERY_ERROR_MESSAGE;
  } else if (value.stack) {
    out.stack = value.stack;
  }
  const code = (value as { code?: unknown }).code;
  if (typeof code === "string" || typeof code === "number") out.code = code;
  if (value.cause !== undefined && depth < MAX_CAUSE_DEPTH) {
    out.cause = serializeError(value.cause, depth + 1);
  }
  return out;
}

function redactError(err: SerializedError, secrets: readonly string[]): SerializedError {
  const out: SerializedError = {
    type: redact(err.type, secrets),
    message: redact(err.message, secrets),
  };
  if (err.stack !== undefined) out.stack = redact(err.stack, secrets);
  if (err.code !== undefined)
    out.code = typeof err.code === "string" ? redact(err.code, secrets) : err.code;
  if (err.cause) out.cause = redactError(err.cause, secrets);
  return out;
}

function field(key: string, value: unknown, secrets: readonly string[]): Primitive {
  if (SENSITIVE_KEY.test(key)) return REDACTED;
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") return redact(value, secrets);
  return OMITTED;
}

const FIXED = new Set(["level", "time", "msg", "err", "req"]);

function buildRecord(level: LogLevel, msg: string, ctx: LogContext | undefined): LogRecord {
  const secrets = sensitiveValues();
  const record: LogRecord = { level, time: new Date().toISOString(), msg: redact(msg, secrets) };
  if (!ctx) return record;
  for (const [key, value] of Object.entries(ctx)) {
    if (FIXED.has(key) || value === undefined) continue;
    record[key] = field(key, value, secrets);
  }
  if (ctx.err !== undefined) record.err = redactError(serializeError(ctx.err), secrets);
  if (ctx.req) {
    record.req = {
      method: redact(String(ctx.req.method), secrets),
      path: redact(String(ctx.req.path), secrets),
    };
  }
  return record;
}

/** Escritura síncrona: un registro `fatal` llega a la salida antes de `process.exit`. */
const writeToFd: LogWriter = (fd, line) => {
  writeSync(fd, line);
};

export function createLogger(write: LogWriter = writeToFd): Logger {
  const log = (level: LogLevel, msg: string, ctx?: LogContext) => {
    const line = `${JSON.stringify(buildRecord(level, msg, ctx))}\n`;
    try {
      write(level === "error" || level === "fatal" ? 2 : 1, line);
    } catch {
      // Sin salida disponible (p. ej. EPIPE) no hay dónde informar: el registro se pierde.
    }
  };
  return {
    debug: (msg, ctx) => log("debug", msg, ctx),
    info: (msg, ctx) => log("info", msg, ctx),
    warn: (msg, ctx) => log("warn", msg, ctx),
    error: (msg, ctx) => log("error", msg, ctx),
    fatal: (msg, ctx) => log("fatal", msg, ctx),
  };
}

export const logger: Logger = createLogger();
