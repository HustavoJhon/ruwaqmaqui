// T17: configuración validada del servidor. main.ts lo importa justo después de ./runtime (T22): los
// módulos ESM se evalúan en orden, así que con configuración inválida el proceso termina aquí, con un
// EnvError que enumera todas las variables a corregir (sin sus valores), antes de cargar auth o db y
// de servir nada. ./runtime lo registra en JSON como error fatal.
import { loadServerEnv } from "@ruwaqmaqui/config";

export const env = loadServerEnv();
