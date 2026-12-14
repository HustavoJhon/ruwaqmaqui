// Better Auth sobre PostgreSQL (T15) con configuración validada (T17).
// El secreto y la URL base se pasan explícitos desde el esquema central de @ruwaqmaqui/config:
// si faltan, son inválidos o el secreto es el de por defecto de Better Auth, importar este módulo
// lanza un EnvError y Better Auth nunca llega a usar su secreto predeterminado.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { loadAuthEnv } from "@ruwaqmaqui/config";
import { db, schema } from "@ruwaqmaqui/db";

const env = loadAuthEnv();

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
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
});
