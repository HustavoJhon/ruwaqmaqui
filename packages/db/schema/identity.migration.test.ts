// T14a (ADR-0006 D2/D8): la migración versionada, aplicada con `bun run db:migrate`, deja en PostgreSQL
// exactamente el esquema de identity.ts y, desde EPIC-04, el de craft-taxonomy.ts.
//
// Pruebas de integración: se omiten si no hay TEST_DATABASE_URL. Solo aceptan una base local
// (localhost, 127.0.0.1 o ::1) y nunca leen DATABASE_URL. La base debe estar migrada antes de ejecutarlas.
// No dejan datos: la prueba de cascadas se ejecuta dentro de una transacción que se revierte.
import { afterAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { is, SQL } from "drizzle-orm";
import { getTableConfig, PgDialect, type PgTable } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { testDatabaseUrl } from "../testing";
import * as artisans from "./artisan-identity";
import * as catalog from "./catalog";
import * as taxonomy from "./craft-taxonomy";
import * as schema from "./identity";

const url = testDatabaseUrl();

const migrationsDir = path.join(import.meta.dir, "../migrations");
const configs = [
  schema.users,
  schema.sessions,
  schema.accounts,
  schema.verifications,
  taxonomy.craftTerms,
  taxonomy.techniqueTerms,
  taxonomy.materialTerms,
  taxonomy.regionTerms,
  taxonomy.categoryTerms,
  artisans.artisanProfiles,
  catalog.products,
  catalog.productImages,
].map((t: PgTable) => getTableConfig(t));

// Clave ordenable de una fila de las consultas al catálogo.
const sorted = (rows: string[]) => [...rows].sort();

// Valor por defecto esperado en information_schema.columns.column_default.
const dialect = new PgDialect();
// Valor por defecto tal como lo muestra PostgreSQL: SQL renderizado (now(), '{}'::uuid[]) y textos citados.
const expectedDefault = (value: unknown): string | null => {
  if (value === undefined) return null;
  if (is(value, SQL)) return dialect.sqlToQuery(value).sql;
  if (typeof value === "string") return `'${value.replaceAll("'", "''")}'::text`;
  return String(value);
};

describe.skipIf(!url)("migraciones aplicadas en PostgreSQL", () => {
  const sql = postgres(url ?? "", { max: 1, onnotice: () => {} });

  afterAll(() => sql.end());

  test("cada migración del journal está registrada una sola vez, con el hash de su archivo", async () => {
    const journal = JSON.parse(
      readFileSync(path.join(migrationsDir, "meta/_journal.json"), "utf8"),
    ) as {
      entries: { tag: string; when: number }[];
    };
    const expected = journal.entries.map((e) => ({
      hash: createHash("sha256")
        .update(readFileSync(path.join(migrationsDir, `${e.tag}.sql`), "utf8"))
        .digest("hex"),
      created_at: String(e.when),
    }));
    const applied = await sql<{ hash: string; created_at: string }[]>`
      select hash, created_at::text from drizzle.__drizzle_migrations order by id`;
    expect(applied.map((r) => ({ ...r }))).toEqual(expected);
  });

  test("las tablas de public son exactamente las del esquema", async () => {
    const rows = await sql<{ name: string }[]>`
      select tablename as name from pg_tables where schemaname = 'public'`;
    expect(sorted(rows.map((r) => r.name))).toEqual(sorted(configs.map((c) => c.name)));
  });

  // Nombre de tipo de PostgreSQL (format_type) para el tipo que declara Drizzle: incluye longitud y arrays.
  const pgTypeName = (drizzleType: string) =>
    drizzleType.replace(/^char\((\d+)\)/, "character($1)");

  for (const config of configs) {
    describe(config.name, () => {
      test("columnas: nombre, tipo, NOT NULL y valor por defecto", async () => {
        const rows = await sql<
          { name: string; type: string; nullable: string; def: string | null }[]
        >`
          select c.column_name as name,
                 format_type(a.atttypid, a.atttypmod) as type,
                 c.is_nullable as nullable,
                 c.column_default as def
          from information_schema.columns c
          join pg_attribute a
            on a.attrelid = (quote_ident(c.table_schema) || '.' || quote_ident(c.table_name))::regclass
           and a.attname = c.column_name
          where c.table_schema = 'public' and c.table_name = ${config.name}`;
        const actual = sorted(rows.map((r) => `${r.name}|${r.type}|${r.nullable}|${r.def}`));
        const expected = sorted(
          config.columns.map(
            (c) =>
              `${c.name}|${pgTypeName(c.getSQLType())}|${c.notNull ? "NO" : "YES"}|${expectedDefault(c.default)}`,
          ),
        );
        expect(actual).toEqual(expected);
      });

      test("clave primaria, UNIQUE y claves foráneas (con ON DELETE)", async () => {
        const rows = await sql<{ def: string }[]>`
          select pg_get_constraintdef(oid) as def from pg_constraint
          where conrelid = ${`public.${config.name}`}::regclass and contype in ('p', 'u', 'f')`;
        const expected = [
          ...config.columns.filter((c) => c.primary).map((c) => `PRIMARY KEY (${c.name})`),
          ...config.columns.filter((c) => c.isUnique).map((c) => `UNIQUE (${c.name})`),
          ...config.uniqueConstraints.map(
            (u) => `UNIQUE (${u.columns.map((c) => c.name).join(", ")})`,
          ),
          ...config.foreignKeys.map((fk) => {
            const ref = fk.reference();
            const cols = ref.columns.map((c) => c.name).join(", ");
            const target = `${getTableConfig(ref.foreignTable).name}(${ref.foreignColumns.map((c) => c.name).join(", ")})`;
            const onDelete = fk.onDelete ? ` ON DELETE ${fk.onDelete.toUpperCase()}` : "";
            return `FOREIGN KEY (${cols}) REFERENCES ${target}${onDelete}`;
          }),
        ];
        expect(sorted(rows.map((r) => r.def))).toEqual(sorted(expected));
      });

      test("restricciones CHECK declaradas en el esquema", async () => {
        const rows = await sql<{ name: string }[]>`
          select conname as name from pg_constraint
          where conrelid = ${`public.${config.name}`}::regclass and contype = 'c'`;
        expect(sorted(rows.map((r) => r.name))).toEqual(sorted(config.checks.map((c) => c.name)));
      });

      test("índices declarados en el esquema (además de los de PK y UNIQUE)", async () => {
        const rows = await sql<{ name: string; def: string }[]>`
          select indexname as name, indexdef as def from pg_indexes
          where schemaname = 'public' and tablename = ${config.name}`;
        const implicit = new Set([
          `${config.name}_pkey`,
          ...config.columns.filter((c) => c.isUnique).map((c) => c.uniqueName),
          ...config.uniqueConstraints.map((u) => u.getName()),
        ]);
        // Sin comillas: PostgreSQL cita los identificadores reservados ("position").
        const actual = rows
          .filter((r) => !implicit.has(r.name))
          .map((r) => r.def.replaceAll('"', ""));
        const expected = config.indexes.map((i) => {
          const cols = i.config.columns.map((c) => (c as { name: string }).name).join(", ");
          const method = i.config.method ?? "btree";
          return `CREATE INDEX ${i.config.name} ON public.${config.name} USING ${method} (${cols})`;
        });
        expect(sorted(actual)).toEqual(sorted(expected));
      });
    });
  }

  test("restricciones y cascadas en datos (transacción revertida)", async () => {
    const id = `t14a-${crypto.randomUUID()}`;
    const rollback = new Error("rollback");
    const result = await sql
      .begin(async (tx) => {
        await tx`insert into users (id, name, email) values (${id}, 'Prueba', ${`${id}@example.invalid`})`;
        await tx`insert into sessions (id, expires_at, token, user_id) values (${`${id}-s`}, now() + interval '1 day', ${`${id}-tok`}, ${id})`;
        await tx`insert into accounts (id, account_id, provider_id, user_id) values (${`${id}-a`}, ${id}, 'credential', ${id})`;

        const [user] = await tx<{ email_verified: boolean; created: boolean }[]>`
          select email_verified, created_at is not null and updated_at is not null as created from users where id = ${id}`;

        // Cada violación en su propio savepoint, para que la transacción siga utilizable.
        const violation = (query: () => Promise<unknown>) =>
          tx.savepoint(query).then(
            () => null,
            (e: { code?: string }) => e.code ?? "sin código",
          );
        const duplicateEmail = await violation(
          () =>
            tx`insert into users (id, name, email) values (${`${id}-2`}, 'Otro', ${`${id}@example.invalid`})`,
        );
        const duplicateToken = await violation(
          () =>
            tx`insert into sessions (id, expires_at, token, user_id) values (${`${id}-s2`}, now(), ${`${id}-tok`}, ${id})`,
        );
        const orphanSession = await violation(
          () =>
            tx`insert into sessions (id, expires_at, token, user_id) values (${`${id}-s3`}, now(), ${`${id}-tok3`}, ${`${id}-nadie`})`,
        );
        const missingName = await violation(
          () =>
            tx`insert into users (id, email) values (${`${id}-3`}, ${`${id}-3@example.invalid`})`,
        );

        await tx`delete from users where id = ${id}`;
        const [left] = await tx<{ sessions: number; accounts: number }[]>`
          select (select count(*) from sessions where user_id = ${id})::int as sessions,
                 (select count(*) from accounts where user_id = ${id})::int as accounts`;

        throw Object.assign(rollback, {
          observed: { user, duplicateEmail, duplicateToken, orphanSession, missingName, left },
        });
      })
      .then(
        () => null,
        (e: Error & { observed?: unknown }) => {
          if (e !== rollback) throw e;
          return e.observed;
        },
      );

    expect(result).toEqual({
      user: { email_verified: false, created: true },
      duplicateEmail: "23505",
      duplicateToken: "23505",
      orphanSession: "23503",
      missingName: "23502",
      left: { sessions: 0, accounts: 0 },
    });
    const [after] = await sql<
      { n: number }[]
    >`select count(*)::int as n from users where id like ${`${id}%`}`;
    expect(after?.n).toBe(0);
  });
});
