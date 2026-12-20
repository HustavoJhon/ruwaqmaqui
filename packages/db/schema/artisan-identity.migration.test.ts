// EPIC-03: restricciones de artisan_profiles sobre la base migrada (transacción revertida, sin datos residuales).
import { afterAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { testDatabaseUrl } from "../testing";

const url = testDatabaseUrl();
const uuid7 = () => Bun.randomUUIDv7();

describe.skipIf(!url)("artisan_profiles en PostgreSQL", () => {
  const sql = postgres(url ?? "", { max: 1, onnotice: () => {} });
  afterAll(() => sql.end());

  test("estado válido, publicado con fecha, un perfil por cuenta y borrado en cascada con la cuenta", async () => {
    const account = `ap-${crypto.randomUUID()}`;
    const rollback = new Error("rollback");
    const codes: Record<string, string | null> = {};
    let afterDelete: number | undefined;
    let defaults: Record<string, unknown> | undefined;
    await sql
      .begin(async (tx) => {
        await tx`insert into users (id, name, email) values (${account}, 'Prueba', ${`${account}@example.invalid`})`;
        const attempt = async (name: string, query: () => Promise<unknown>) => {
          await tx`savepoint s`;
          try {
            await query();
            codes[name] = null;
            await tx`release savepoint s`;
          } catch (error) {
            codes[name] = (error as { code?: string }).code ?? "?";
            await tx`rollback to savepoint s`;
          }
        };
        await attempt(
          "estado desconocido",
          () => tx`
          insert into artisan_profiles (id, account_id, status, display_name, locale)
          values (${uuid7()}, ${account}, 'archived', 'Taller', 'es')`,
        );
        await attempt(
          "publicado sin fecha",
          () => tx`
          insert into artisan_profiles (id, account_id, status, display_name, locale)
          values (${uuid7()}, ${account}, 'published', 'Taller', 'es')`,
        );
        await attempt(
          "cuenta inexistente",
          () => tx`
          insert into artisan_profiles (id, account_id, display_name, locale)
          values (${uuid7()}, ${`${account}-no`}, 'Taller', 'es')`,
        );
        await attempt(
          "primer perfil",
          () => tx`
          insert into artisan_profiles (id, account_id, display_name, locale)
          values (${uuid7()}, ${account}, 'Taller', 'es')`,
        );
        await attempt(
          "segundo perfil de la misma cuenta",
          () => tx`
          insert into artisan_profiles (id, account_id, display_name, locale)
          values (${uuid7()}, ${account}, 'Otro taller', 'es')`,
        );
        [defaults] = await tx`
          select status, bio, technique_ids, material_ids, published_at from artisan_profiles
          where account_id = ${account}`;
        await tx`delete from users where id = ${account}`;
        [{ n: afterDelete }] = await tx<{ n: number }[]>`
          select count(*)::int as n from artisan_profiles where account_id = ${account}`;
        throw rollback;
      })
      .catch((error) => {
        if (error !== rollback) throw error;
      });

    expect(codes).toEqual({
      "estado desconocido": "23514",
      "publicado sin fecha": "23514",
      "cuenta inexistente": "23503",
      "primer perfil": null,
      "segundo perfil de la misma cuenta": "23505",
    });
    expect(defaults).toEqual({
      status: "draft",
      bio: "",
      technique_ids: [],
      material_ids: [],
      published_at: null,
    });
    expect(afterDelete).toBe(0);
  });
});
