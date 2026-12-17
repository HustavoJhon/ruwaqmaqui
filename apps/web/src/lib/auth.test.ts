import { describe, expect, test } from "bun:test";
import { type AuthErrorCode, createAuthClient } from "./auth";

const user = {
  id: "u1",
  name: "Rosa",
  email: "rosa@example.invalid",
  emailVerified: false,
  image: null,
  createdAt: "2026-12-17T00:00:00.000Z",
};

type Call = { url: string; method: string; body?: unknown; credentials?: RequestCredentials };

function fakeFetch(respond: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      credentials: init?.credentials,
    };
    calls.push(call);
    return respond(call);
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const json = (body: unknown, status = 200) => Response.json(body, { status });
const client = (respond: (call: Call) => Response | Promise<Response>) => {
  const fake = fakeFetch(respond);
  return {
    calls: fake.calls,
    auth: createAuthClient({ baseUrl: "http://app.test", fetch: fake.fetch }),
  };
};

describe("cliente de autenticación de la web", () => {
  test("signUp envía nombre, email y contraseña al mismo origen y devuelve solo los datos públicos", async () => {
    const { auth, calls } = client(() => json({ token: "secreto", user }));
    const input = { name: "Rosa", email: "rosa@example.invalid", password: "una-clave-larga" };
    expect(await auth.signUp(input)).toEqual({
      ok: true,
      user: { id: "u1", name: "Rosa", email: "rosa@example.invalid", emailVerified: false },
    });
    expect(calls).toEqual([
      {
        url: "http://app.test/api/auth/sign-up/email",
        method: "POST",
        body: input,
        credentials: "same-origin",
      },
    ]);
  });

  test("el token de la respuesta nunca sale del cliente", async () => {
    const { auth } = client(() => json({ token: "secreto", redirect: false, user }));
    const result = await auth.signIn({ email: user.email, password: "x".repeat(8) });
    expect(JSON.stringify(result)).not.toContain("secreto");
  });

  const cases: [string, Response, AuthErrorCode][] = [
    ["401 credenciales", json({ code: "INVALID_EMAIL_OR_PASSWORD" }, 401), "invalid_credentials"],
    [
      "422 email existente",
      json({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }, 422),
      "email_unavailable",
    ],
    ["400 contraseña corta", json({ code: "PASSWORD_TOO_SHORT" }, 400), "invalid_input"],
    ["422 otro error", json({ code: "FAILED_TO_CREATE_USER" }, 422), "invalid_input"],
    ["429 límite", json({ message: "Too many requests" }, 429), "rate_limited"],
    ["500 sin JSON", new Response("boom", { status: 500 }), "unavailable"],
    ["200 sin usuario", json({}), "unavailable"],
  ];
  for (const [name, response, error] of cases) {
    test(`traduce ${name} a "${error}"`, async () => {
      const { auth } = client(() => response.clone());
      expect(await auth.signIn({ email: user.email, password: "x".repeat(8) })).toEqual({
        ok: false,
        error,
      });
    });
  }

  test("un fallo de red se traduce a unavailable, sin excepción", async () => {
    const { auth } = client(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(await auth.signUp({ name: "a", email: "a@b.co", password: "x".repeat(8) })).toEqual({
      ok: false,
      error: "unavailable",
    });
    expect(await auth.signOut()).toBe(false);
  });

  test("getSession devuelve el usuario o null, y lanza si el servidor falla", async () => {
    expect(await client(() => json({ session: { id: "s" }, user })).auth.getSession()).toEqual({
      id: "u1",
      name: "Rosa",
      email: "rosa@example.invalid",
      emailVerified: false,
    });
    expect(await client(() => json(null)).auth.getSession()).toBeNull();
    expect(client(() => json({}, 500)).auth.getSession()).rejects.toThrow("500");
  });

  test("signOut hace POST a /sign-out", async () => {
    const { auth, calls } = client(() => json({ success: true }));
    expect(await auth.signOut()).toBe(true);
    expect(calls.map((c) => [c.method, c.url])).toEqual([
      ["POST", "http://app.test/api/auth/sign-out"],
    ]);
  });
});
