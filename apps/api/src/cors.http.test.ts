// US-02.2.1: CORS con Better Auth real, por HTTP contra apps/api arrancada como proceso y PostgreSQL.
//
// - apps/api arranca con CORS_ALLOWED_ORIGINS = un origen web distinto del de la API (como una web en otro
//   subdominio) y NODE_ENV=test (sin los orígenes de Vite).
// - Comprueba que una web autorizada puede registrarse, iniciar sesión, consultar la sesión y cerrarla con
//   cookies (CORS con credenciales y trustedOrigins de Better Auth alineados), y que un origen ajeno no llega a
//   crear cuentas ni sesiones.
// - Usuarios cors-…@example.invalid, borrados al terminar. Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";

setDefaultTimeout(30_000);

const url = testDatabaseUrl();
const WEB = "https://web.ruwaqmaqui.test";
const EVIL = "https://evil.example";

describe.skipIf(!url)("CORS con Better Auth sobre PostgreSQL", () => {
  const prefix = `cors-${crypto.randomUUID().slice(0, 8)}`;
  let sql: ReturnType<typeof createTestSql>;
  let proc: Bun.Subprocess<"ignore", "pipe", "pipe"> | undefined;
  let logs = "";
  let base = "";

  beforeAll(async () => {
    sql = createTestSql();
    const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
    const port = probe.port;
    await probe.stop(true);
    base = `http://127.0.0.1:${port}`;
    proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        PORT: String(port),
        NODE_ENV: "test",
        DATABASE_URL: url ?? "",
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: base,
        CORS_ALLOWED_ORIGINS: WEB,
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    for (const stream of [proc.stdout, proc.stderr])
      void (async () => {
        for await (const chunk of stream) logs += new TextDecoder().decode(chunk);
      })();
    for (let i = 0; i < 80; i++) {
      if (proc.exitCode !== null) throw new Error(`apps/api terminó al arrancar:\n${logs}`);
      if (
        await fetch(`${base}/health`).then(
          (r) => r.ok,
          () => false,
        )
      )
        return;
      await Bun.sleep(100);
    }
    throw new Error(`apps/api no respondió:\n${logs}`);
  });

  afterAll(async () => {
    proc?.kill("SIGTERM");
    await proc?.exited;
    await sql`delete from users where email like ${`${prefix}-%`}`;
    await sql.end();
  });

  const newUser = (tag: string) => ({
    name: `CORS ${tag}`,
    email: `${prefix}-${tag}@example.invalid`,
    password: `clave-${crypto.randomUUID()}`,
  });

  async function call(
    method: string,
    route: string,
    options: { origin?: string; body?: unknown; cookie?: string } = {},
  ) {
    const headers: Record<string, string> = {};
    if (options.origin) headers.origin = options.origin;
    if (options.body !== undefined) headers["content-type"] = "application/json";
    if (options.cookie) headers.cookie = options.cookie;
    const res = await fetch(`${base}/api${route}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {}
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .find((c) => c?.startsWith("better-auth.session_token="));
    return { res, json, cookie };
  }

  const usersWith = async (email: string) =>
    Number((await sql`select count(*)::int as n from users where email = ${email}`)[0]?.n);

  test("una web autorizada se registra, consulta la sesión y la cierra, con CORS y cookies", async () => {
    const user = newUser("web");
    const pre = await fetch(`${base}/api/auth/sign-up/email`, {
      method: "OPTIONS",
      headers: {
        origin: WEB,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });
    expect(pre.status).toBe(204);
    expect(pre.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(pre.headers.get("access-control-allow-credentials")).toBe("true");

    const signUp = await call("POST", "/auth/sign-up/email", { origin: WEB, body: user });
    expect(signUp.res.status).toBe(200);
    expect(signUp.res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(signUp.res.headers.get("access-control-allow-credentials")).toBe("true");
    expect(signUp.cookie).toBeDefined();

    const session = await call("GET", "/auth/get-session", { origin: WEB, cookie: signUp.cookie });
    expect(session.res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(session.json?.user?.email).toBe(user.email);

    // Con trustedOrigins alineado, Better Auth acepta el POST con cookie desde la web autorizada.
    const out = await call("POST", "/auth/sign-out", {
      origin: WEB,
      body: {},
      cookie: signUp.cookie,
    });
    expect(out.res.status).toBe(200);
    expect((await call("GET", "/auth/get-session", { cookie: signUp.cookie })).json).toBeNull();
  });

  test("la web servida por la propia API (Origin = BETTER_AUTH_URL) sigue funcionando", async () => {
    const user = newUser("self");
    expect(
      (await call("POST", "/auth/sign-up/email", { origin: base, body: user })).res.status,
    ).toBe(200);
    const login = await call("POST", "/auth/sign-in/email", {
      origin: base,
      body: { email: user.email, password: user.password },
    });
    expect(login.res.status).toBe(200);
    expect(login.cookie).toBeDefined();
    // GET del mismo origen, sin cabecera Origin, como hace el navegador.
    expect(
      (await call("GET", "/auth/get-session", { cookie: login.cookie })).json?.user?.email,
    ).toBe(user.email);
  });

  test("un origen ajeno no crea cuentas ni sesiones: 403 antes de Better Auth", async () => {
    const victim = newUser("victima");
    await call("POST", "/auth/sign-up/email", { origin: WEB, body: victim });

    const attacker = newUser("ajeno");
    const signUp = await call("POST", "/auth/sign-up/email", { origin: EVIL, body: attacker });
    expect(signUp.res.status).toBe(403);
    expect(signUp.json).toEqual({ error: "origin_not_allowed" });
    expect(signUp.cookie).toBeUndefined();
    expect(await usersWith(attacker.email)).toBe(0);

    const signIn = await call("POST", "/auth/sign-in/email", {
      origin: EVIL,
      body: { email: victim.email, password: victim.password },
    });
    expect(signIn.res.status).toBe(403);
    expect(signIn.cookie).toBeUndefined();
    expect(signIn.res.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("los orígenes de Vite no están autorizados fuera de development", async () => {
    const res = await call("GET", "/craft-taxonomy/crafts", { origin: "http://localhost:5173" });
    expect(res.res.status).toBe(403);
  });

  test("la taxonomía pública admite CORS solo para la web autorizada", async () => {
    const ok = await call("GET", "/craft-taxonomy/crafts", { origin: WEB });
    expect(ok.res.status).toBe(200);
    expect(ok.res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect((await call("GET", "/craft-taxonomy/crafts", { origin: EVIL })).res.status).toBe(403);
  });
});

describe("arranque con CORS_ALLOWED_ORIGINS inválida", () => {
  test.each([
    ["comodín", "test", "*", "no admite comodines"],
    ["http en producción", "production", "http://web.example.com", "solo admite orígenes https://"],
  ])("%s: apps/api no arranca", async (_, NODE_ENV, CORS_ALLOWED_ORIGINS, expected) => {
    const proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        NODE_ENV,
        PORT: "1",
        DATABASE_URL: "postgres://unused:unused@127.0.0.1:1/unused",
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: "https://api.example.com",
        CORS_ALLOWED_ORIGINS,
      },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [out, err, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    expect(code).not.toBe(0);
    expect(out + err).toContain(expected);
  });
});
