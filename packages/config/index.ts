// Punto de entrada público del package.
export {
  authEnvSchema,
  BETTER_AUTH_DEFAULT_SECRET,
  databaseEnvSchema,
  DEV_WEB_ORIGINS,
  EnvError,
  loadAuthEnv,
  loadDatabaseEnv,
  loadServerEnv,
  MIN_AUTH_SECRET_LENGTH,
  postgresUrl,
  postgresUrlCheck,
  resolveAllowedOrigins,
  serverEnvSchema,
  type AuthEnv,
  type DatabaseEnv,
  type ServerEnv,
} from "./src/env";
