// T12 (ADR-0006 D1): el esquema PostgreSQL de identity cubre lo que exige la versión instalada de Better Auth.
// No necesita base de datos: compara los metadatos de Drizzle con getAuthTables().
import { describe, expect, test } from "bun:test";
import { getTableColumns } from "drizzle-orm";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { getAuthTables } from "better-auth/db";
import * as schema from "./identity";

// Debe reflejar las opciones de packages/auth/src/auth.ts que añaden campos o tablas
// (hoy solo emailAndPassword). Si se activa un plugin allí, hay que añadirlo aquí.
const authTables = getAuthTables({ emailAndPassword: { enabled: true } });

// Modelo de Better Auth → tabla de Drizzle (mismo mapeo que recibirá drizzleAdapter en T15).
const tables: Record<string, PgTable> = {
  user: schema.users,
  session: schema.sessions,
  account: schema.accounts,
  verification: schema.verifications,
};

// Tipo de campo de Better Auth → dataType de la columna de Drizzle.
const dataTypes: Record<string, string> = {
  string: "string",
  boolean: "boolean",
  date: "date",
  number: "number",
};

const tableName = (table: PgTable) => getTableConfig(table).name;

describe("esquema identity frente a Better Auth instalado", () => {
  test("hay una tabla por cada modelo de Better Auth, y ninguna de más", () => {
    expect(Object.keys(tables).sort()).toEqual(Object.keys(authTables).sort());
  });

  for (const [model, definition] of Object.entries(authTables)) {
    const table = tables[model]!;
    const columns = getTableColumns(table);
    const config = getTableConfig(table);

    describe(`${model} → ${config.name}`, () => {
      test("id es text y clave primaria", () => {
        expect(columns.id?.primary).toBe(true);
        expect(columns.id?.dataType).toBe("string");
      });

      for (const [field, attributes] of Object.entries(definition.fields)) {
        const key = attributes.fieldName ?? field;

        test(`${field}: existe, con tipo, obligatoriedad y unicidad correctos`, () => {
          const column = columns[key];
          expect(column).toBeDefined();
          expect(String(column!.dataType)).toBe(dataTypes[String(attributes.type)]!);
          // Obligatorio en Better Auth ⇔ NOT NULL. Un opcional NOT NULL rompería las inserciones sin ese campo.
          expect(column!.notNull).toBe(attributes.required === true);
          if (attributes.unique) expect(column!.isUnique).toBe(true);
        });

        if (attributes.references) {
          const ref = attributes.references;
          test(`${field}: FK a ${ref.model}.${ref.field} con ON DELETE ${ref.onDelete ?? "no action"}`, () => {
            const foreignKey = config.foreignKeys.find(
              (candidate) => candidate.reference().columns[0]?.name === columns[key]!.name,
            );
            expect(foreignKey).toBeDefined();
            const reference = foreignKey!.reference();
            expect(tableName(reference.foreignTable)).toBe(tableName(tables[ref.model]!));
            expect(reference.foreignColumns[0]?.name).toBe(
              getTableColumns(tables[ref.model]!)[ref.field]!.name,
            );
            expect(foreignKey!.onDelete).toBe(ref.onDelete ?? "no action");
          });
        }
      }

      test("no hay columnas NOT NULL sin valor por defecto que Better Auth no rellene", () => {
        const known = new Set([
          "id",
          ...Object.entries(definition.fields).map(([f, a]) => a.fieldName ?? f),
        ]);
        const unexpected = Object.entries(columns)
          .filter(([key, column]) => !known.has(key) && column.notNull && !column.hasDefault)
          .map(([key]) => key);
        expect(unexpected).toEqual([]);
      });
    });
  }
});
