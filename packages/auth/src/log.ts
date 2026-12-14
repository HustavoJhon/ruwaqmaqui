// T24: registros internos de Better Auth. Sin dependencias del entorno, para probarlo aislado.
export type AuthLogLevel = "debug" | "info" | "warn" | "error";
export type AuthLogSink = (level: AuthLogLevel, message: string, args: readonly unknown[]) => void;

export const AUTH_QUERY_LOG_MESSAGE = "Consulta SQL fallida (consulta y parámetros omitidos)";

/**
 * T24: con la base caída, Better Auth registra el mensaje del error de Drizzle, que empieza por
 * «Failed query:» e incluye el SQL y sus parámetros (tokens de sesión, emails). Ese texto nunca se
 * reenvía tal cual.
 */
export function sanitizeAuthLogMessage(message: string): string {
  return /failed query/i.test(message) ? AUTH_QUERY_LOG_MESSAGE : message;
}

// Sin destino configurado, solo nivel y mensaje saneado: los argumentos (errores con la consulta)
// no se imprimen nunca.
const defaultSink: AuthLogSink = (level, message) => {
  process.stderr.write(`${level.toUpperCase()} [Better Auth]: ${message}\n`);
};
let logSink: AuthLogSink = defaultSink;

/** Redirige los registros de Better Auth al logger de quien sirve la autenticación (apps/api). */
export function setAuthLogSink(sink: AuthLogSink | undefined): void {
  logSink = sink ?? defaultSink;
}

/** Función `logger.log` de Better Auth: sanea el mensaje y lo entrega al destino configurado. */
export function authLog(level: AuthLogLevel, message: string, ...args: unknown[]): void {
  logSink(level, sanitizeAuthLogMessage(message), args);
}
