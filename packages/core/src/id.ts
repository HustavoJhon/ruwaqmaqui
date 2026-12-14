// T16 (ARQ §06, US-01.2.2): identificadores UUIDv7 (RFC 9562) para las tablas nuevas desde EPIC-02.
//
// Uso:
//   import { generateId } from "@ruwaqmaqui/core";
//   await db.insert(artisanProfiles).values({ id: generateId(), ... });
// En Drizzle, la columna es `uuid("id").primaryKey()`, o `.$defaultFn(generateId)` para que Drizzle la rellene.
// En PostgreSQL se guarda en el tipo nativo `uuid` (16 bytes).
//
// No se aplica a las tablas de autenticación (users, sessions, accounts, verifications): sus `id` son
// `text` y los genera Better Auth (T16, riesgo «aplicar retroactivamente»).
//
// Formato: 48 bits de milisegundos Unix | versión 7 | 12 bits de contador | variante 10 | 62 bits aleatorios.
// - Ordenable: el texto en minúsculas ordena igual que el tiempo de creación, también como `uuid` en PostgreSQL.
// - Monótono dentro del proceso (RFC 9562 §6.2, método 1): en el mismo milisegundo, o si el reloj retrocede
//   hasta MAX_CLOCK_REGRESSION_MS, se reutiliza el último instante y se incrementa el contador. Al desbordarse,
//   se avanza un milisegundo. Un retroceso mayor vuelve a la hora real: no se ancla en un instante erróneo.
// - Sin dependencias: solo Web Crypto (`crypto.getRandomValues`), disponible en Bun, navegadores y Node.
// - El instante de creación es legible en el ID; no lo uses donde revelar esa fecha sea un problema.

const COUNTER_MAX = 0xfff;
const COUNTER_SEED_MAX = 0x7ff; // la semilla deja libre el bit alto: al menos 2048 IDs por milisegundo
/** Retroceso del reloj tolerado. Si es mayor (reloj corregido tras un salto al futuro), se vuelve a la hora real. */
export const MAX_CLOCK_REGRESSION_MS = 10_000;

/** Crea un generador con su propio estado. `now` permite inyectar el reloj en pruebas. */
export function createIdGenerator(now: () => number = Date.now): () => string {
  let lastMs = -1;
  let counter = 0;

  return function generate(): string {
    const current = now();
    const random = crypto.getRandomValues(new Uint8Array(10));
    const seed = (((random[0] ?? 0) << 8) | (random[1] ?? 0)) & COUNTER_SEED_MAX;

    if (current > lastMs || lastMs - current > MAX_CLOCK_REGRESSION_MS) {
      lastMs = current;
      counter = seed;
    } else if (counter < COUNTER_MAX) {
      counter += 1;
    } else {
      lastMs += 1;
      counter = seed;
    }

    const bytes = new Uint8Array(16);
    let ms = lastMs;
    for (let i = 5; i >= 0; i--) {
      bytes[i] = ms % 256;
      ms = Math.floor(ms / 256);
    }
    bytes[6] = 0x70 | (counter >> 8);
    bytes[7] = counter & 0xff;
    bytes.set(random.subarray(2, 10), 8);
    bytes[8] = 0x80 | ((bytes[8] ?? 0) & 0x3f);

    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}

/** Genera un UUIDv7 en minúsculas (`xxxxxxxx-xxxx-7xxx-[89ab]xxx-xxxxxxxxxxxx`). Un generador por proceso. */
export const generateId: () => string = createIdGenerator();

/** UUIDv7 en minúsculas, el formato que produce `generateId()`. */
export const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Milisegundos Unix codificados en un UUIDv7 (48 bits iniciales). */
export function idTimestamp(id: string): number {
  if (!UUID_V7_PATTERN.test(id)) throw new Error("No es un UUIDv7 válido.");
  return Number.parseInt(id.slice(0, 8) + id.slice(9, 13), 16);
}
