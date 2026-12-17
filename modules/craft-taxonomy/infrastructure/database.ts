// Tipo de la conexión Drizzle que recibe la infraestructura del módulo: la de @ruwaqmaqui/db en el runtime,
// o una de prueba (o una transacción) en los tests. Se inyecta: el módulo no abre conexiones propias.
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type Database = PgDatabase<PgQueryResultHKT, Record<string, unknown>>;
