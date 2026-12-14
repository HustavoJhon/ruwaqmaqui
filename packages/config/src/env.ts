// T17: esquema Zod centralizado de las variables de entorno (docs/architecture/07-convenciones/nombres.md).
//
// Una sola definición por variable. Cada consumidor valida solo lo que usa:
//   packages/db → loadDatabaseEnv()   packages/auth → loadAuthEnv()   apps/api → loadServerEnv() (todas)
// Los mensajes nombran la variable y la regla incumplida, pero **nunca** repiten el valor recibido:
// una URL de base de datos puede llevar la contraseña y el secreto es secreto.
import { z } from "zod";

/** Secreto que Better Auth 1.6 usa si no recibe ninguno. Tiene 39 caracteres: la longitud no basta para rechazarlo. */
export const BETTER_AUTH_DEFAULT_SECRET = "better-auth-secret-12345678901234567890";
/** Mínimo que el propio Better Auth recomienda (avisa por debajo de 32). */
export const MIN_AUTH_SECRET_LENGTH = 32;

type Check = (value: string) => string | undefined;

// Variable obligatoria: ausente o vacía → `missing`; si está, cada check puede devolver un mensaje de error.
function required(missing: string, ...checks: Check[]) {
  return z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string({ error: () => missing }).superRefine((value, ctx) => {
      for (const check of checks) {
        const message = check(value);
        if (message) {
          ctx.addIssue({ code: "custom", message });
          return;
        }
      }
    }),
  );
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}

/** Regla de URL PostgreSQL, reutilizable para otras variables (p. ej. TEST_DATABASE_URL). */
export function postgresUrlCheck(name: string): Check {
  return (value) => {
    const url = parseUrl(value);
    if (!url)
      return `${name} no es una URL válida: se espera postgres://usuario:contraseña@host:puerto/base.`;
    if (url.protocol !== "postgres:" && url.protocol !== "postgresql:")
      return `${name} debe usar postgres:// o postgresql://.`;
    if (!url.hostname) return `${name} debe indicar el host de PostgreSQL.`;
    return undefined;
  };
}

export const postgresUrl = (name: string) =>
  required(
    `Falta ${name}: define la URL de PostgreSQL (postgres://usuario:contraseña@host:puerto/base).`,
    postgresUrlCheck(name),
  );

const databaseFields = {
  DATABASE_URL: postgresUrl("DATABASE_URL"),
};

const authFields = {
  BETTER_AUTH_SECRET: required(
    `Falta BETTER_AUTH_SECRET: define un secreto aleatorio de al menos ${MIN_AUTH_SECRET_LENGTH} caracteres (openssl rand -hex 32).`,
    (value) =>
      value.length < MIN_AUTH_SECRET_LENGTH
        ? `BETTER_AUTH_SECRET debe tener al menos ${MIN_AUTH_SECRET_LENGTH} caracteres (openssl rand -hex 32).`
        : undefined,
    (value) =>
      value === BETTER_AUTH_DEFAULT_SECRET
        ? "BETTER_AUTH_SECRET no puede ser el secreto por defecto de Better Auth."
        : undefined,
  ),
  BETTER_AUTH_URL: required(
    "Falta BETTER_AUTH_URL: define la URL pública de la API (por ejemplo http://127.0.0.1:3000).",
    (value) => {
      const url = parseUrl(value);
      if (!url || (url.protocol !== "http:" && url.protocol !== "https:"))
        return "BETTER_AUTH_URL debe ser una URL http:// o https:// válida.";
      if (url.username || url.password) return "BETTER_AUTH_URL no debe incluir credenciales.";
      return undefined;
    },
  ),
};

const serverFields = {
  PORT: z.preprocess(
    (value) => (value === "" || value === undefined ? "3000" : value),
    z
      .string()
      .regex(/^\d+$/, { error: "PORT debe ser un número entero entre 1 y 65535." })
      .transform(Number)
      .refine((port) => port >= 1 && port <= 65535, {
        error: "PORT debe ser un número entero entre 1 y 65535.",
      }),
  ),
  NODE_ENV: z.preprocess(
    (value) => (value === "" || value === undefined ? "development" : value),
    z.enum(["development", "test", "production"], {
      error: "NODE_ENV debe ser development, test o production.",
    }),
  ),
};

export const databaseEnvSchema = z.object(databaseFields);
export const authEnvSchema = z.object(authFields);
export const serverEnvSchema = z.object({ ...databaseFields, ...authFields, ...serverFields });

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type AuthEnv = z.infer<typeof authEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

type Source = Record<string, string | undefined>;

/** Error de configuración: un mensaje por variable inválida, sin valores. */
export class EnvError extends Error {
  readonly variables: string[];
  constructor(issues: { variable: string; message: string }[]) {
    super(
      `Configuración de entorno inválida (ver .env.example):\n${issues.map((i) => `  - ${i.message}`).join("\n")}`,
    );
    this.name = "EnvError";
    this.variables = issues.map((i) => i.variable);
  }
}

function load<T extends z.ZodType>(schema: T, source: Source): z.infer<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  throw new EnvError(
    result.error.issues.map((issue) => ({
      variable: String(issue.path[0] ?? "?"),
      message: issue.message,
    })),
  );
}

export const loadDatabaseEnv = (source: Source = process.env): DatabaseEnv =>
  load(databaseEnvSchema, source);
export const loadAuthEnv = (source: Source = process.env): AuthEnv => load(authEnvSchema, source);
export const loadServerEnv = (source: Source = process.env): ServerEnv =>
  load(serverEnvSchema, source);
