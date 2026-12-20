// Better Auth sobre PostgreSQL (T15) con configuración validada (T17).
// El secreto y la URL base se pasan explícitos desde el esquema central de @ruwaqmaqui/config:
// si faltan, son inválidos o el secreto es el de por defecto de Better Auth, importar este módulo
// lanza un EnvError y Better Auth nunca llega a usar su secreto predeterminado.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { loadAuthEnv, resolveAllowedOrigins } from "@ruwaqmaqui/config";
import { db, schema } from "@ruwaqmaqui/db";
import { authLog } from "./log";

const env = loadAuthEnv();

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  // US-02.2.1: los mismos orígenes que acepta CORS en apps/api. Un POST con otro Origin sigue recibiendo
  // 403 INVALID_ORIGIN (CSRF). Sin esta lista, solo se confiaba en el origen de baseURL.
  trustedOrigins: resolveAllowedOrigins(env),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  logger: {
    log: authLog,
  },
  // T24: con la base caída, Better Auth imprimía por consola el error de Drizzle con la consulta y
  // sus parámetros (tokens de sesión, emails), y su router añadía un `console.error` incondicional.
  // Con `throw`, los APIError (401, 422…) se siguen respondiendo igual y el resto de errores sale de
  // `auth.handler` hacia quien lo sirve, que lo registra con su logger (apps/api: app.onError).
  onAPIError: {
    throw: true,
  },
});
