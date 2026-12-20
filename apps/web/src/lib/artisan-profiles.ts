// Cliente de perfiles de artesano (EPIC-03) para apps/web: RPC tipado con hono/client sobre el tipo del router
// del módulo. Mismo origen: la cookie de sesión (HttpOnly) la envía el navegador.
//
// Las lecturas devuelven datos o null (404) y lanzan ProfileApiError ante lo inesperado; las escrituras
// devuelven un resultado con el motivo del fallo, para que el formulario muestre el mensaje adecuado.
import type {
  ArtisanProfilesRouter,
  OwnerProfileView,
  ProfileCardView,
  ProfileContent,
  ProfileDisplay,
  ProfileField,
  ProfileIssue,
  PublicProfileView,
} from "@ruwaqmaqui/artisan-identity";
import { hc } from "hono/client";

export type {
  OwnerProfileView,
  ProfileCardView,
  ProfileContent,
  ProfileDisplay,
  PublicProfileView,
};

export class ProfileApiError extends Error {
  override name = "ProfileApiError";
  constructor(readonly status: number) {
    super(`La API de perfiles respondió ${status}.`);
  }
}

export type ProfileFailure =
  | { kind: "invalid"; issues: ProfileIssue[] }
  | { kind: "incomplete"; missing: ProfileField[] }
  | { kind: "exists" }
  | { kind: "not_found" }
  | { kind: "not_published" }
  | { kind: "signed_out" }
  | { kind: "unavailable" };

export type ProfileResult =
  | { ok: true; profile: OwnerProfileView }
  | { ok: false; failure: ProfileFailure };

async function toResult(res: Response): Promise<ProfileResult> {
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (res.ok && body?.profile) return { ok: true, profile: body.profile as OwnerProfileView };
  const error = body?.error;
  if (res.status === 401) return { ok: false, failure: { kind: "signed_out" } };
  if (error === "invalid_profile")
    return { ok: false, failure: { kind: "invalid", issues: body?.issues as ProfileIssue[] } };
  if (error === "profile_incomplete")
    return { ok: false, failure: { kind: "incomplete", missing: body?.missing as ProfileField[] } };
  if (error === "profile_exists") return { ok: false, failure: { kind: "exists" } };
  if (error === "profile_not_found") return { ok: false, failure: { kind: "not_found" } };
  if (error === "profile_not_published") return { ok: false, failure: { kind: "not_published" } };
  return { ok: false, failure: { kind: "unavailable" } };
}

/** Ejecuta una escritura; un fallo de red se trata como "no disponible". */
const attempt = (call: () => Promise<Response>) =>
  call().then(toResult, (): ProfileResult => ({ ok: false, failure: { kind: "unavailable" } }));

export function createArtisanProfilesClient(options: { baseUrl: string; fetch?: typeof fetch }) {
  const client = hc<ArtisanProfilesRouter>(`${options.baseUrl}/api/artisan-profiles`, {
    fetch: options.fetch,
  });

  return {
    /** El perfil de la sesión, o null si todavía no tiene. Sin sesión: ProfileApiError(401). */
    async getOwn(): Promise<OwnerProfileView | null> {
      const res = await client.me.$get();
      const status: number = res.status;
      if (status === 404) return null;
      if (!res.ok) throw new ProfileApiError(status);
      return ((await res.json()) as { profile: OwnerProfileView }).profile;
    },

    create: (content: ProfileContent) => attempt(() => client.me.$post({ json: content })),
    update: (content: ProfileContent) => attempt(() => client.me.$put({ json: content })),
    requestPublication: () => attempt(() => client.me.publication.$post()),
    unpublish: () => attempt(() => client.me.publication.$delete()),

    /** Perfiles publicados; opcionalmente de un oficio y una región. */
    async listPublic(
      filter: { craftId?: string; regionId?: string } = {},
    ): Promise<ProfileCardView[]> {
      // hono/client omite los valores undefined de la consulta.
      const res = await client.profiles.$get({
        query: { craftId: filter.craftId || undefined, regionId: filter.regionId || undefined },
      });
      if (!res.ok) throw new ProfileApiError(res.status);
      return (await res.json()).profiles;
    },

    /** Un perfil publicado, o null si no existe o no es público. */
    async getPublic(profileId: string): Promise<PublicProfileView | null> {
      const res = await client.profiles[":profileId"].$get({ param: { profileId } });
      const status: number = res.status;
      if (status === 404) return null;
      if (!res.ok) throw new ProfileApiError(status);
      return ((await res.json()) as { profile: PublicProfileView }).profile;
    },
  };
}

export const artisanProfiles = createArtisanProfilesClient({
  baseUrl: typeof window === "undefined" ? "" : window.location.origin,
});
