// Punto de entrada público del package.
export {
  checkDatabaseConnection,
  client,
  closeDatabase,
  CONNECT_TIMEOUT_SECONDS,
  db,
} from "./src/index";
export * as schema from "./schema/identity";
