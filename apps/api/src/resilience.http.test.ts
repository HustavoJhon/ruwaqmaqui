// T24 (gate): una interrupción temporal de PostgreSQL no deja la API en un estado irrecuperable.
//
// apps/api se arranca como proceso propio (`bun src/main.ts`) y se conecta a la base de pruebas a
// través de un proxy TCP local de esta prueba. El proxy simula la caída sin tocar el servidor
// PostgreSQL real ni depender de Docker, así que el escenario es reproducible en local y en CI:
//   - "refused": el proxy deja de escuchar y corta las conexiones abiertas (ECONNREFUSED);
//   - "blackhole": acepta conexiones pero no reenvía nada (base que no responde).
// En todo momento el proceso de la API es el mismo (mismo PID): no se reinicia.
// Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import net from "node:net";
import path from "node:path";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";
import type { LogRecord } from "./logger";

setDefaultTimeout(60_000);

const url = testDatabaseUrl();

type Mode = "up" | "refused" | "blackhole";

/** Proxy TCP 127.0.0.1:<port> → PostgreSQL de pruebas, con caída y recuperación controladas. */
class PgProxy {
  private server: net.Server | undefined;
  private readonly sockets = new Set<net.Socket>();
  mode: Mode = "up";
  port = 0;
  /** Conexiones que llegaron a abrirse hacia PostgreSQL (para comprobar que se reconecta). */
  upstreamOpened = 0;

  constructor(private readonly target: { host: string; port: number }) {}

  private track(socket: net.Socket) {
    this.sockets.add(socket);
    socket.on("close", () => this.sockets.delete(socket));
    socket.on("error", () => socket.destroy());
  }

  async listen(): Promise<void> {
    const server = net.createServer((client) => {
      this.track(client);
      if (this.mode === "blackhole") return; // acepta y no reenvía nada
      const upstream = net.connect(this.target.port, this.target.host);
      this.track(upstream);
      upstream.on("connect", () => this.upstreamOpened++);
      client.pipe(upstream);
      upstream.pipe(client);
      client.on("close", () => upstream.destroy());
      upstream.on("close", () => client.destroy());
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(this.port, "127.0.0.1", () => resolve());
    });
    this.port = (server.address() as net.AddressInfo).port;
    this.server = server;
  }

  private dropConnections() {
    for (const socket of this.sockets) socket.destroy();
  }

  async close(): Promise<void> {
    const server = this.server;
    this.server = undefined;
    this.dropConnections();
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  async set(mode: Mode): Promise<void> {
    this.mode = mode;
    this.dropConnections();
    if (mode === "refused") await this.close();
    else if (!this.server) await this.listen();
  }

  get openSockets() {
    return this.sockets.size;
  }
}

describe.skipIf(!url)("T24: caída y recuperación de PostgreSQL sin reiniciar la API", () => {
  const prefix = `t24-${crypto.randomUUID().slice(0, 8)}`;
  const secret = crypto.randomUUID() + crypto.randomUUID();
  const user = {
    email: `${prefix}@example.invalid`,
    password: `Pw-${crypto.randomUUID()}`,
    name: "Prueba T24",
  };
  const dbUrl = new URL(url ?? "postgres://x@127.0.0.1:5432/x");
  const proxy = new PgProxy({ host: dbUrl.hostname, port: Number(dbUrl.port || 5432) });
  let sql: ReturnType<typeof createTestSql>;
  let proc: Bun.Subprocess<"ignore", "pipe", "pipe"> | undefined;
  let done: Promise<void> = Promise.resolve();
  let logs = "";
  let base = "";
  let pid = 0;
  let cookie = "";
  let token = "";

  async function freePort(): Promise<number> {
    const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
    const port = probe.port;
    await probe.stop(true);
    if (port === undefined) throw new Error("sin puerto libre");
    return port;
  }

  const alive = () => proc !== undefined && proc.exitCode === null && proc.pid === pid;

  async function timed(route: string, init: RequestInit = {}) {
    const started = performance.now();
    const res = await fetch(`${base}${route}`, init);
    const text = await res.text();
    return { status: res.status, text, ms: performance.now() - started, res };
  }

  const health = () => timed("/health");

  function auth(route: string, body?: unknown, withCookie = false) {
    const headers: Record<string, string> = { origin: base };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (withCookie) headers.cookie = cookie;
    return timed(`/api/auth${route}`, {
      method: body === undefined ? "GET" : "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  /** Ninguna respuesta de error lleva detalles internos de la base o de la sesión. */
  function expectNoInternals(text: string) {
    for (const value of [
      token,
      user.email,
      user.password,
      dbUrl.hostname === "127.0.0.1" ? String(proxy.port) : dbUrl.hostname,
      "select",
      "Failed query",
      "ECONN",
      "postgres",
      "sessions",
    ]) {
      if (value) expect(text).not.toContain(value);
    }
  }

  beforeAll(async () => {
    sql = createTestSql();
    await proxy.listen();
    const port = await freePort();
    base = `http://127.0.0.1:${port}`;
    const viaProxy = new URL(dbUrl);
    viaProxy.hostname = "127.0.0.1";
    viaProxy.port = String(proxy.port);
    proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        PORT: String(port),
        DATABASE_URL: viaProxy.href,
        BETTER_AUTH_SECRET: secret,
        BETTER_AUTH_URL: base,
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    pid = proc.pid;
    const collect = async (stream: ReadableStream<Uint8Array>) => {
      for await (const chunk of stream) logs += new TextDecoder().decode(chunk);
    };
    done = Promise.all([collect(proc.stdout), collect(proc.stderr)]).then(() => {});
    for (let i = 0; i < 80; i++) {
      if (proc.exitCode !== null) throw new Error(`apps/api terminó al arrancar:\n${logs}`);
      if (
        await fetch(`${base}/api/auth/ok`).then(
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
    if (proc && proc.exitCode === null) {
      proc.kill("SIGTERM");
      await proc.exited;
    }
    await done;
    await proxy.close();
    await sql`delete from users where email like ${`${prefix}%`}`;
    await sql.end();
  });

  test("1. base operativa: /health 200 y una operación real (registro y sesión)", async () => {
    expect((await health()).status).toBe(200);
    const signUp = await auth("/sign-up/email", user);
    expect(signUp.status).toBe(200);
    token = JSON.parse(signUp.text).token;
    const set = signUp.res.headers.getSetCookie().map((h) => h.split(";")[0]);
    cookie = set.join("; ");
    const session = await auth("/get-session", undefined, true);
    expect(session.status).toBe(200);
    expect(JSON.parse(session.text).user.email).toBe(user.email);
    expect(alive()).toBe(true);
  });

  test("2-4. base caída (conexión rechazada): 503 inmediato, API viva, fallos controlados", async () => {
    await proxy.set("refused");
    const h = await health();
    expect(h.status).toBe(503);
    expect(JSON.parse(h.text)).toEqual({ status: "error", checks: { database: "unavailable" } });
    expect(h.ms).toBeLessThan(1_000);

    const session = await auth("/get-session", undefined, true);
    expect(session.status).toBe(500);
    expect(JSON.parse(session.text)).toEqual({
      message: "Failed to get session",
      code: "FAILED_TO_GET_SESSION",
    });
    const signIn = await auth("/sign-in/email", { email: user.email, password: user.password });
    expect(signIn.status).toBe(500);
    expect(JSON.parse(signIn.text)).toEqual({ error: "Internal Server Error" });
    const signUp = await auth("/sign-up/email", { ...user, email: `${prefix}-b@example.invalid` });
    expect(signUp.status).toBe(500);
    for (const r of [h, session, signIn, signUp]) expectNoInternals(r.text);
    expect(alive()).toBe(true);
  });

  test("5-7. base restablecida: 200 y operaciones reales sin reiniciar la API", async () => {
    const opened = proxy.upstreamOpened;
    await proxy.set("up");
    expect((await health()).status).toBe(200);
    const session = await auth("/get-session", undefined, true);
    expect(session.status).toBe(200);
    expect(JSON.parse(session.text).session.token).toBe(token);
    const signIn = await auth("/sign-in/email", { email: user.email, password: user.password });
    expect(signIn.status).toBe(200);
    const second = { ...user, email: `${prefix}-c@example.invalid` };
    expect((await auth("/sign-up/email", second)).status).toBe(200);
    expect(proxy.upstreamOpened).toBeGreaterThan(opened); // el pool abrió conexiones nuevas
    expect(alive()).toBe(true);
  });

  test("base que no responde: /health 503 en el límite de 2 s, fallo acotado y recuperación", async () => {
    await proxy.set("blackhole");
    // La primera petición puede encontrar en el pool una conexión recién cortada y fallar al instante
    // (error transitorio); también es un 503. La siguiente abre una conexión que nunca responde.
    expect((await health()).status).toBe(503);
    const h = await health();
    expect(h.status).toBe(503);
    expect(h.ms).toBeGreaterThanOrEqual(1_900);
    expect(h.ms).toBeLessThan(3_000);
    // Las operaciones de autenticación fallan al agotarse connect_timeout del pool (3 s por consulta,
    // hasta dos en serie): 500 controlado antes del idleTimeout de 10 s de Bun.serve.
    const session = await auth("/get-session", undefined, true);
    expect(session.status).toBe(500);
    expect(session.ms).toBeLessThan(9_000);
    expectNoInternals(session.text);
    expect(alive()).toBe(true);

    await proxy.set("up");
    expect((await health()).status).toBe(200);
    expect((await auth("/get-session", undefined, true)).status).toBe(200);
    expect(alive()).toBe(true);
  });

  test("8. sin conexiones abandonadas, cierre limpio y logs JSON sin datos internos", async () => {
    expect(alive()).toBe(true);
    proc?.kill("SIGTERM");
    expect(await proc?.exited).toBe(0);
    await done;
    // Todas las conexiones de la API a PostgreSQL pasan por el proxy: tras el cierre no queda ninguna.
    for (let i = 0; i < 20 && proxy.openSockets > 0; i++) await Bun.sleep(50);
    expect(proxy.openSockets).toBe(0);

    const lines = logs.split("\n").filter((l) => l.trim() !== "");
    expect(lines.filter((l) => !l.startsWith("{"))).toEqual([]);
    const records = lines.map((l) => JSON.parse(l) as LogRecord);
    expect(records.some((r) => r.msg === "Health check: PostgreSQL no disponible")).toBe(true);
    expect(records.some((r) => r.msg.startsWith("Better Auth:"))).toBe(true);
    for (const value of [token, user.email, user.password, secret, "Failed query", "select "]) {
      expect(logs).not.toContain(value);
    }
    const dbPassword = decodeURIComponent(dbUrl.password);
    if (dbPassword) expect(logs).not.toContain(dbPassword);
  });
});
