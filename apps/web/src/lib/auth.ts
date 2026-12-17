// Cliente de autenticación de apps/web: llamadas al handler de Better Auth montado por apps/api en /api/auth
// (RUNBOOKS/authentication.md). Mismo origen siempre: la cookie de sesión es HttpOnly y la gestiona el
// navegador; esta capa nunca lee ni guarda el token.
//
// Devuelve resultados, no excepciones: la UI decide el mensaje a partir de un código propio, sin mostrar
// los mensajes internos de Better Auth.

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export type AuthErrorCode =
  /** Email o contraseña incorrectos (el mismo código en ambos casos). */
  | "invalid_credentials"
  /** No se pudo crear la cuenta con ese email. No se distingue si ya existe. */
  | "email_unavailable"
  /** Datos rechazados por el servidor (email mal formado, contraseña fuera de rango). */
  | "invalid_input"
  | "rate_limited"
  /** Error del servidor o de red. */
  | "unavailable";

export type AuthResult = { ok: true; user: SessionUser } | { ok: false; error: AuthErrorCode };

const toUser = (user: SessionUser): SessionUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  emailVerified: user.emailVerified,
});

function errorFor(status: number, code: string | undefined): AuthErrorCode {
  if (status === 401) return "invalid_credentials";
  if (status === 422 && code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")
    return "email_unavailable";
  if (status === 429) return "rate_limited";
  if (status === 400 || status === 422) return "invalid_input";
  return "unavailable";
}

export function createAuthClient(options: { baseUrl: string; fetch?: typeof fetch }) {
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init));
  const url = (path: string) => `${options.baseUrl}/api/auth${path}`;

  async function post(path: string, body: unknown): Promise<Response | null> {
    try {
      return await doFetch(url(path), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        credentials: "same-origin",
      });
    } catch {
      return null;
    }
  }

  async function authenticate(path: string, body: unknown): Promise<AuthResult> {
    const res = await post(path, body);
    if (!res) return { ok: false, error: "unavailable" };
    const json = (await res.json().catch(() => null)) as {
      user?: SessionUser;
      code?: string;
    } | null;
    if (res.ok && json?.user) return { ok: true, user: toUser(json.user) };
    return { ok: false, error: errorFor(res.status, json?.code) };
  }

  return {
    /** Usuario de la sesión actual, o `null` sin sesión. Lanza si el servidor no responde bien. */
    async getSession(): Promise<SessionUser | null> {
      const res = await doFetch(url("/get-session"), { credentials: "same-origin" });
      if (!res.ok) throw new Error(`get-session respondió ${res.status}`);
      const json = (await res.json()) as { user?: SessionUser } | null;
      return json?.user ? toUser(json.user) : null;
    },

    signUp(input: { name: string; email: string; password: string }): Promise<AuthResult> {
      return authenticate("/sign-up/email", input);
    },

    signIn(input: { email: string; password: string }): Promise<AuthResult> {
      return authenticate("/sign-in/email", input);
    },

    /** Cierra la sesión. `false` si el servidor no lo confirmó. */
    async signOut(): Promise<boolean> {
      const res = await post("/sign-out", {});
      return res?.ok ?? false;
    },
  };
}

export type AuthClient = ReturnType<typeof createAuthClient>;

export const authClient = createAuthClient({
  baseUrl: typeof window === "undefined" ? "" : window.location.origin,
});
