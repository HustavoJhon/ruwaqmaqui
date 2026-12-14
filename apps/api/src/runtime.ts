// T22: tratamiento de los errores fatales del proceso de apps/api. main.ts lo importa en primer
// lugar, antes que ./env, para que un error de configuración también se registre en JSON: Bun envía
// a `uncaughtException` los errores lanzados al evaluar un módulo y los de un top-level await.
import { fileURLToPath } from "node:url";
import { logger, type Logger } from "./logger";

/** Mensaje del registro de arranque. Las pruebas lo usan para detectar un arranque (o su ausencia). */
export const STARTUP_MESSAGE = "Servidor iniciado";

export const FATAL_MESSAGES = {
  uncaughtException: "Excepción no capturada; el proceso termina",
  unhandledRejection: "Promesa rechazada sin capturar; el proceso termina",
} as const;

type FatalEvent = keyof typeof FATAL_MESSAGES;

export interface ProcessLike {
  on(event: FatalEvent, listener: (err: unknown) => void): unknown;
  exit(code: number): void;
}

/**
 * Registra los errores fatales como `fatal` y termina con código 1, igual que el comportamiento
 * por defecto pero con un único registro estructurado en lugar del volcado de Bun. Si mientras
 * termina llega otro error, no se registra de nuevo.
 */
export function installFatalHandlers(log: Logger = logger, proc: ProcessLike = process): void {
  let exiting = false;
  for (const event of Object.keys(FATAL_MESSAGES) as FatalEvent[]) {
    proc.on(event, (err) => {
      if (exiting) return;
      exiting = true;
      log.fatal(FATAL_MESSAGES[event], { err, event });
      proc.exit(1);
    });
  }
}

// Solo en el proceso del servidor (`bun src/main.ts`). Las pruebas que importan main.ts conservan
// el tratamiento de errores de su propio runner.
if (Bun.main === fileURLToPath(new URL("./main.ts", import.meta.url))) {
  installFatalHandlers();
}
