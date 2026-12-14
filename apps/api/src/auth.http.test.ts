// T14b (ADR-0006 D2/D8): registro, inicio de sesión, sesión y cierre por HTTP real contra apps/api
// conectada a PostgreSQL. Sin correo ni verificación de email (fuera de alcance).
//
// - apps/api se arranca como proceso propio (`bun src/main.ts`) en un puerto libre, con un entorno
//   mínimo y temporal: DATABASE_URL = TEST_DATABASE_URL (local, ya migrada), un BETTER_AUTH_SECRET
//   aleatorio por ejecución y BETTER_AUTH_URL = la URL del propio servidor. Nada sale del proceso.
// - Las peticiones van al mismo origen (cabecera Origin = BETTER_AUTH_URL), como haría la web
//   servida por la API o el proxy de Vite: no dependen de CORS.
// - Cada caso crea su propio usuario y su propio tarro de cookies. Todo se borra al final.
// - Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";
import type { LogRecord } from "./logger";
import { STARTUP_MESSAGE } from "./runtime";

setDefaultTimeout(30_000);

const url = testDatabaseUrl();
const COOKIE = "better-auth.session_token";

type Api = { proc: Bun.Subprocess<"ignore", "pipe", "pipe">; done: Promise<void> };

describe.skipIf(!url)("autenticación por HTTP sobre PostgreSQL", () => {
  const prefix = `t14b-${crypto.randomUUID().slice(0, 8)}`;
  const secret = crypto.randomUUID() + crypto.randomUUID();
  const passwords: string[] = [];
  let logs = "";
  let starts = 0;
  let base = "";
  let api: Api | undefined;
  let sql: ReturnType<typeof createTestSql>;

  async function freePort(): Promise<number> {
    const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
    const port = probe.port;
    await probe.stop(true);
    if (port === undefined) throw new Error("sin puerto libre");
    return port;
  }

  async function startApi(port: number): Promise<Api> {
    const proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        PORT: String(port),
        DATABASE_URL: url ?? "",
        BETTER_AUTH_SECRET: secret,
        BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    const collect = async (stream: ReadableStream<Uint8Array>) => {
      for await (const chunk of stream) logs += new TextDecoder().decode(chunk);
    };
    const done = Promise.all([collect(proc.stdout), collect(proc.stderr)]).then(() => {});
    for (let i = 0; i < 80; i++) {
      if (proc.exitCode !== null) throw new Error(`apps/api terminó al arrancar:\n${logs}`);
      const ok = await fetch(`http://127.0.0.1:${port}/api/auth/ok`).then(
        (r) => r.ok,
        () => false,
      );
      if (ok) {
        starts++;
        return { proc, done };
      }
      await Bun.sleep(100);
    }
    proc.kill();
    throw new Error(`apps/api no respondió:\n${logs}`);
  }

  async function stopApi(): Promise<number | null> {
    if (!api) return null;
    api.proc.kill("SIGTERM");
    const code = await api.proc.exited;
    await api.done;
    api = undefined;
    return code;
  }

  // Tarro de cookies por caso: guarda lo que el servidor emite y lo reenvía.
  class Jar {
    private cookies = new Map<string, string>();
    store(res: Response) {
      for (const header of res.headers.getSetCookie()) {
        const [pair = ""] = header.split(";");
        const eq = pair.indexOf("=");
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1);
        if (value === "" || /max-age=0/i.test(header)) this.cookies.delete(name);
        else this.cookies.set(name, value);
      }
    }
    header() {
      return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    }
    has(name: string) {
      return this.cookies.has(name);
    }
  }

  async function call(
    method: "GET" | "POST",
    route: string,
    options: { body?: unknown; jar?: Jar; cookie?: string; origin?: string | null } = {},
  ) {
    const headers: Record<string, string> = {};
    if (options.origin !== null) headers.origin = options.origin ?? base;
    if (options.body !== undefined) headers["content-type"] = "application/json";
    const cookie = options.cookie ?? options.jar?.header();
    if (cookie) headers.cookie = cookie;
    const init: RequestInit = { method, headers, redirect: "manual" };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    const res = await fetch(`${base}/api/auth${route}`, init);
    options.jar?.store(res);
    const text = await res.text();
    return { res, text, json: text ? JSON.parse(text) : undefined };
  }

  function newUser(label: string) {
    const password = `Pw-${crypto.randomUUID()}`;
    passwords.push(password);
    return { email: `${prefix}-${label}@example.invalid`, password, name: `Prueba ${label}` };
  }

  async function signUp(user: ReturnType<typeof newUser>, jar = new Jar()) {
    const r = await call("POST", "/sign-up/email", { body: user, jar });
    expect(r.res.status).toBe(200);
    return { ...r, jar };
  }

  const sessionCookie = (res: Response) =>
    res.headers.getSetCookie().find((h) => h.startsWith(`${COOKIE}=`));

  beforeAll(async () => {
    sql = createTestSql();
    const [migrated] = await sql<{ n: number }[]>`
      select count(*)::int as n from drizzle.__drizzle_migrations`;
    if (!migrated || migrated.n < 1)
      throw new Error("La base de TEST_DATABASE_URL no está migrada.");
    const port = await freePort();
    base = `http://127.0.0.1:${port}`;
    api = await startApi(port);
  });

  afterAll(async () => {
    await stopApi();
    if (sql) {
      await sql`delete from users where email like ${`${prefix}-%`}`;
      await sql.end();
    }
  });

  test("registro → 200, cookie de sesión HttpOnly y filas en users, accounts y sessions", async () => {
    const user = newUser("registro");
    const { res, text, json } = await signUp(user);

    expect(json.user).toMatchObject({ email: user.email, name: user.name, emailVerified: false });
    expect(typeof json.token).toBe("string");
    expect(text).not.toContain(user.password);
    expect(json.user).not.toHaveProperty("password");

    const cookie = sessionCookie(res);
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/; HttpOnly/);
    expect(cookie).toMatch(/; SameSite=Lax/);
    expect(cookie).toMatch(/; Path=\//);
    expect(cookie).not.toMatch(/; Secure/); // HTTP local: Secure solo con baseURL https

    const [row] = await sql<
      { users: number; sessions: number; provider: string; password: string }[]
    >`
      select (select count(*) from users where email = ${user.email})::int as users,
             (select count(*) from sessions where token = ${json.token} and user_id = ${json.user.id})::int as sessions,
             a.provider_id as provider, a.password
      from accounts a where a.user_id = ${json.user.id}`;
    expect(row?.users).toBe(1);
    expect(row?.sessions).toBe(1);
    expect(row?.provider).toBe("credential");
    expect(row?.password).not.toBe(user.password); // se guarda el hash, no la contraseña
    expect(row?.password).not.toContain(user.password);
    expect(row?.password.length).toBeGreaterThan(40);
  });

  test("login → 200 y get-session con la cookie emitida devuelve ese usuario y esa sesión", async () => {
    const user = newUser("login");
    await signUp(user);

    const jar = new Jar();
    const login = await call("POST", "/sign-in/email", {
      body: { email: user.email, password: user.password },
      jar,
    });
    expect(login.res.status).toBe(200);
    expect(login.json.user.email).toBe(user.email);
    expect(login.text).not.toContain(user.password);
    expect(jar.has(COOKIE)).toBe(true);

    const session = await call("GET", "/get-session", { jar });
    expect(session.res.status).toBe(200);
    expect(session.json.user.email).toBe(user.email);
    expect(session.json.session.token).toBe(login.json.token);
    expect(session.json.session.userId).toBe(login.json.user.id);

    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from sessions where token = ${login.json.token}`;
    expect(row?.n).toBe(1);

    const anonymous = await call("GET", "/get-session");
    expect(anonymous.res.status).toBe(200);
    expect(anonymous.json).toBeNull();
  });

  test("logout → 200, la cookie se revoca y la sesión deja de ser válida", async () => {
    const user = newUser("logout");
    await signUp(user);
    const jar = new Jar();
    const login = await call("POST", "/sign-in/email", {
      body: { email: user.email, password: user.password },
      jar,
    });
    const oldCookie = jar.header();

    const out = await call("POST", "/sign-out", { body: {}, jar });
    expect(out.res.status).toBe(200);
    expect(out.json).toEqual({ success: true });
    expect(sessionCookie(out.res)).toMatch(/^better-auth\.session_token=; Max-Age=0/);
    expect(jar.has(COOKIE)).toBe(false);

    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from sessions where token = ${login.json.token}`;
    expect(row?.n).toBe(0);

    // La cookie antigua, reenviada a mano, ya no abre sesión.
    const replay = await call("GET", "/get-session", { cookie: oldCookie });
    expect(replay.res.status).toBe(200);
    expect(replay.json).toBeNull();
  });

  test("email duplicado → 422 controlado, sin segunda fila ni cookie", async () => {
    const user = newUser("duplicado");
    await signUp(user);
    const again = await call("POST", "/sign-up/email", {
      body: { ...user, password: `${user.password}-otra` },
    });
    expect(again.res.status).toBe(422);
    expect(again.json.code).toBe("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
    expect(sessionCookie(again.res)).toBeUndefined();
    expect(again.text).not.toContain(user.password);

    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from users where email = ${user.email}`;
    expect(row?.n).toBe(1);
  });

  test("contraseña incorrecta o email desconocido → 401, sin cookie ni sesión nueva", async () => {
    const user = newUser("credenciales");
    const { json } = await signUp(user);
    const [before] = await sql<{ n: number }[]>`
      select count(*)::int as n from sessions where user_id = ${json.user.id}`;

    const wrong = await call("POST", "/sign-in/email", {
      body: { email: user.email, password: `${user.password}-mal` },
    });
    expect(wrong.res.status).toBe(401);
    expect(wrong.json.code).toBe("INVALID_EMAIL_OR_PASSWORD");
    expect(sessionCookie(wrong.res)).toBeUndefined();
    expect(wrong.text).not.toContain(user.password);

    const unknown = await call("POST", "/sign-in/email", {
      body: { email: `${prefix}-nadie@example.invalid`, password: user.password },
    });
    expect(unknown.res.status).toBe(401);
    expect(unknown.json.code).toBe("INVALID_EMAIL_OR_PASSWORD"); // mismo error: no revela si el email existe

    const [after] = await sql<{ n: number }[]>`
      select count(*)::int as n from sessions where user_id = ${json.user.id}`;
    expect(after?.n).toBe(before?.n);
  });

  test("un usuario no accede ni revoca la sesión de otro; una cookie alterada no vale", async () => {
    const a = await signUp(newUser("a"));
    const b = await signUp(newUser("b"));

    const asA = await call("GET", "/get-session", { jar: a.jar });
    expect(asA.json.user.id).toBe(a.json.user.id);
    expect(asA.json.user.id).not.toBe(b.json.user.id);

    const list = await call("GET", "/list-sessions", { jar: a.jar });
    expect(list.res.status).toBe(200);
    expect(list.json.every((s: { userId: string }) => s.userId === a.json.user.id)).toBe(true);
    expect(list.json.some((s: { token: string }) => s.token === b.json.token)).toBe(false);

    // A intenta revocar la sesión de B: Better Auth no la borra.
    await call("POST", "/revoke-session", { body: { token: b.json.token }, jar: a.jar });
    const bStill = await call("GET", "/get-session", { jar: b.jar });
    expect(bStill.json.user.id).toBe(b.json.user.id);

    // Cookie firmada alterada y token sin firma: ninguno abre sesión.
    const signed = a.jar.header().split(`${COOKIE}=`)[1]?.split(";")[0] ?? "";
    const tampered = `${COOKIE}=${signed.slice(0, 4)}${signed[4] === "A" ? "B" : "A"}${signed.slice(5)}`;
    expect((await call("GET", "/get-session", { cookie: tampered })).json).toBeNull();
    expect(
      (await call("GET", "/get-session", { cookie: `${COOKIE}=${b.json.token}` })).json,
    ).toBeNull();
  });

  test("con cookie de sesión, un POST sin Origin o con Origin ajeno → 403 (CSRF)", async () => {
    const { jar } = await signUp(newUser("csrf"));
    const missing = await call("POST", "/sign-out", { body: {}, jar, origin: null });
    expect(missing.res.status).toBe(403);
    expect(missing.json.code).toBe("MISSING_OR_NULL_ORIGIN");
    const foreign = await call("POST", "/sign-out", {
      body: {},
      jar,
      origin: "https://evil.example",
    });
    expect(foreign.res.status).toBe(403);
    expect(foreign.json.code).toBe("INVALID_ORIGIN");
    // La sesión sigue intacta.
    expect((await call("GET", "/get-session", { jar })).json?.user).toBeDefined();
  });

  test("la sesión sigue válida tras reiniciar apps/api (PostgreSQL sigue activo)", async () => {
    const user = newUser("reinicio");
    await signUp(user);
    const jar = new Jar();
    const login = await call("POST", "/sign-in/email", {
      body: { email: user.email, password: user.password },
      jar,
    });
    expect(login.res.status).toBe(200);
    const pidBefore = api?.proc.pid;

    expect(await stopApi()).toBe(0); // cierre limpio con SIGTERM
    const down = await fetch(`${base}/api/auth/ok`).then(
      () => "arriba",
      () => "caída",
    );
    expect(down).toBe("caída");

    api = await startApi(Number(new URL(base).port));
    expect(api.proc.pid).not.toBe(pidBefore);

    const session = await call("GET", "/get-session", { jar });
    expect(session.res.status).toBe(200);
    expect(session.json.user.email).toBe(user.email);
    expect(session.json.session.token).toBe(login.json.token);
  });

  test("GET /health (T23): 200 con la base real, sin cookies ni credenciales", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok", checks: { database: "ok" } });
  });

  test("los logs de apps/api no contienen contraseñas, el secreto ni credenciales de la base", () => {
    const dbPassword = decodeURIComponent(new URL(url ?? "").password);
    // T22: cada línea de apps/api es un registro JSON y cada arranque deja un registro info.
    // Excepción conocida: Better Auth escribe sus propios avisos en texto plano (p. ej.
    // «WARN [Better Auth]: Invalid password»); no salen de código de apps/api (pendiente, ver T22).
    const lines = logs.split("\n").filter((line) => line.trim() !== "");
    for (const line of lines.filter((l) => !l.startsWith("{")))
      expect(line).toContain("[Better Auth]:");
    const records = lines.filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as LogRecord);
    const startups = records.filter((r) => r.msg === STARTUP_MESSAGE);
    expect(startups.length).toBe(starts);
    for (const r of startups) expect(r).toMatchObject({ level: "info", port: expect.any(Number) });
    for (const password of passwords) expect(logs).not.toContain(password);
    expect(logs).not.toContain(secret);
    if (dbPassword) expect(logs).not.toContain(dbPassword);
  });
});
