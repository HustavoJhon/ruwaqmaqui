// T15 (ADR-0006 D1/D4/D8): el adaptador Drizzle de Better Auth (provider "pg") lee y escribe
// en las cuatro tablas de identity sobre PostgreSQL. Usa el adaptador interno, sin HTTP:
// registro e inicio de sesión por HTTP son T14b.
//
// Integración: se omite sin TEST_DATABASE_URL, que debe ser local y estar migrada. El runtime recibe
// esa URL como DATABASE_URL solo dentro de este proceso de prueba. Las filas creadas se borran al final.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { testDatabaseUrl } from "@ruwaqmaqui/db/testing";

const url = testDatabaseUrl();

describe.skipIf(!url)("Better Auth sobre PostgreSQL (adaptador drizzle, provider pg)", () => {
  const prefix = `t15-${crypto.randomUUID()}`;
  const email = `${prefix}@example.invalid`;
  let ctx: Awaited<(typeof import("./auth"))["auth"]["$context"]>;
  let sql: (typeof import("@ruwaqmaqui/db"))["client"];
  let closeDatabase: (typeof import("@ruwaqmaqui/db"))["closeDatabase"];

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.BETTER_AUTH_SECRET = crypto.randomUUID() + crypto.randomUUID(); // solo para esta prueba
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const db = await import("@ruwaqmaqui/db");
    sql = db.client;
    closeDatabase = db.closeDatabase;
    ctx = await (await import("./auth")).auth.$context;
  });

  afterAll(async () => {
    if (!sql) return;
    await sql`delete from verifications where identifier like ${`${prefix}%`}`;
    await sql`delete from users where email = ${email}`;
    await closeDatabase();
  });

  test("usa el adaptador drizzle con provider pg (fechas y booleanos nativos)", () => {
    const options = ctx.adapter.options as {
      provider?: string;
      adapterConfig?: { supportsDates?: boolean; supportsBooleans?: boolean };
    };
    expect(ctx.adapter.id).toBe("drizzle");
    expect(options.provider).toBe("pg");
    expect(options.adapterConfig?.supportsDates).toBe(true);
    expect(options.adapterConfig?.supportsBooleans).toBe(true);
  });

  test("usuario, cuenta y sesión se escriben en users, accounts y sessions, y se leen de vuelta", async () => {
    const user = await ctx.internalAdapter.createUser({ email, name: "Prueba T15" });
    expect(user.emailVerified).toBe(false);
    expect(user.createdAt).toBeInstanceOf(Date);

    await ctx.internalAdapter.createAccount({
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: "hash-de-prueba",
    });
    const session = await ctx.internalAdapter.createSession(user.id);
    expect(session.expiresAt).toBeInstanceOf(Date);

    const [row] = await sql<
      { users: number; accounts: number; sessions: number; verified: boolean; tz: string }[]
    >`
      select (select count(*) from users where id = ${user.id})::int as users,
             (select count(*) from accounts where user_id = ${user.id} and password = 'hash-de-prueba')::int as accounts,
             (select count(*) from sessions where user_id = ${user.id} and token = ${session.token})::int as sessions,
             (select email_verified from users where id = ${user.id}) as verified,
             pg_typeof((select expires_at from sessions where token = ${session.token}))::text as tz`;
    expect(row).toEqual({
      users: 1,
      accounts: 1,
      sessions: 1,
      verified: false,
      tz: "timestamp with time zone",
    });

    const found = await ctx.internalAdapter.findSession(session.token);
    expect(found?.user.email).toBe(email);
    expect(found?.session.userId).toBe(user.id);

    const byEmail = await ctx.internalAdapter.findUserByEmail(email, { includeAccounts: true });
    expect(byEmail?.accounts.map((a) => a.providerId)).toEqual(["credential"]);
  });

  test("un email duplicado se rechaza (UNIQUE en users.email)", async () => {
    await expect(ctx.internalAdapter.createUser({ email, name: "Duplicado" })).rejects.toThrow();
  });

  test("verificaciones: crear, leer y borrar por identificador", async () => {
    const identifier = `${prefix}-verify`;
    await ctx.internalAdapter.createVerificationValue({
      identifier,
      value: "valor",
      expiresAt: new Date(Date.now() + 60_000),
    });
    expect((await ctx.internalAdapter.findVerificationValue(identifier))?.value).toBe("valor");
    await ctx.internalAdapter.deleteVerificationByIdentifier(identifier);
    expect(await ctx.internalAdapter.findVerificationValue(identifier)).toBeNull();
  });

  test("borrar el usuario elimina sus sesiones y cuentas", async () => {
    const user = await ctx.internalAdapter.findUserByEmail(email);
    if (!user) throw new Error("falta el usuario de la prueba anterior");
    await ctx.internalAdapter.deleteUser(user.user.id);
    const [left] = await sql<{ users: number; accounts: number; sessions: number }[]>`
      select (select count(*) from users where id = ${user.user.id})::int as users,
             (select count(*) from accounts where user_id = ${user.user.id})::int as accounts,
             (select count(*) from sessions where user_id = ${user.user.id})::int as sessions`;
    expect(left).toEqual({ users: 0, accounts: 0, sessions: 0 });
  });
});
