// Cuenta autenticada de una petición, a partir de la sesión de Better Auth (cookie). La usan los módulos que
// exigen sesión (artisan-identity) sin depender de la autenticación.
import type { Account } from "@ruwaqmaqui/artisan-identity";

type SessionLookup = (
  headers: Headers,
) => Promise<{ user: { id: string; emailVerified: boolean } } | null>;

export function createSessionAccountResolver(getSession: SessionLookup) {
  return async function resolveAccount(request: Request): Promise<Account | null> {
    const session = await getSession(request.headers);
    if (!session) return null;
    return { id: session.user.id, emailVerified: session.user.emailVerified === true };
  };
}
