// La sesión se carga una vez en la ruta raíz y se comparte con las demás rutas. Tras iniciar o cerrar
// sesión, `router.invalidate()` vuelve a cargarla.
import { getRouteApi } from "@tanstack/react-router";
import { authClient, type SessionUser } from "./auth";

/** Usuario de la sesión, o `null`. Si la API no responde, se trata como sin sesión. */
export const loadSession = (): Promise<SessionUser | null> =>
  authClient.getSession().catch(() => null);

const rootApi = getRouteApi("__root__");

export function useSessionUser(): SessionUser | null {
  return (rootApi.useLoaderData() as { user: SessionUser | null }).user;
}
