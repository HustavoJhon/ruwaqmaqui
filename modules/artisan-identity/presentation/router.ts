// API HTTP de artisan-identity. apps/api la monta en /api/artisan-profiles y apps/web la consume con
// hono/client a partir del tipo ArtisanProfilesRouter (ARQ §07).
//
// Públicas (sin sesión), solo perfiles publicados; revalidables con ETag (If-None-Match → 304):
//   GET  /profiles?craftId&regionId   200 { profiles } (filtros opcionales)
//   GET  /profiles/:profileId     200 { profile } · 404 profile_not_found
// Del dueño (sesión obligatoria, 401 unauthorized; respuestas no cacheables). Solo actúan sobre el perfil de la
// cuenta de la sesión: no existe ninguna ruta que reciba el ID de otro perfil.
//   GET    /me                    200 { profile } · 404 profile_not_found
//   POST   /me                    201 { profile } · 409 profile_exists · 400 invalid_profile | invalid_body
//   PUT    /me                    200 { profile } · 404 · 400 · 422 profile_incomplete
//   POST   /me/publication        200 { profile } · 404 · 422 profile_incomplete
//   DELETE /me/publication        200 { profile } · 404 · 409 profile_not_published
// Los cuerpos son JSON (Content-Type obligatorio) y como máximo de 64 KiB.
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { etag } from "hono/etag";
import { createMiddleware } from "hono/factory";
import { validator } from "hono/validator";
import type { Context } from "hono";
import {
  type Account,
  ProfileAlreadyExistsError,
  ProfileNotFoundError,
} from "../application/ports";
import type { Profiles } from "../application/profiles";
import { InvalidProfileError, ProfileStateError } from "../domain/profile";
import { parseProfileInput } from "./input";

// Los perfiles públicos cambian en cuanto su dueño los edita o publica: siempre se revalidan (ETag → 304).
export const PUBLIC_CACHE_CONTROL = "public, no-cache";
export const MAX_BODY_BYTES = 64 * 1024;

export interface ArtisanProfilesRouterDeps {
  profiles: Profiles;
  /** Cuenta de la sesión de la petición, o null sin sesión válida. */
  resolveAccount(request: Request): Promise<Account | null>;
}

/** Traduce los errores del módulo a respuestas HTTP; cualquier otro error sigue a app.onError (500). */
function failure(c: Context, error: unknown) {
  if (error instanceof InvalidProfileError)
    return c.json({ error: "invalid_profile" as const, issues: error.issues }, 400);
  if (error instanceof ProfileStateError && error.code === "incomplete")
    return c.json({ error: "profile_incomplete" as const, missing: error.missing }, 422);
  if (error instanceof ProfileStateError)
    return c.json({ error: "profile_not_published" as const }, 409);
  if (error instanceof ProfileNotFoundError)
    return c.json({ error: "profile_not_found" as const }, 404);
  if (error instanceof ProfileAlreadyExistsError)
    return c.json({ error: "profile_exists" as const }, 409);
  throw error;
}

export function createArtisanProfilesRouter(deps: ArtisanProfilesRouterDeps) {
  const requireAccount = createMiddleware<{ Variables: { account: Account } }>(async (c, next) => {
    c.header("Cache-Control", "no-store");
    const account = await deps.resolveAccount(c.req.raw);
    if (!account) return c.json({ error: "unauthorized" as const }, 401);
    c.set("account", account);
    await next();
  });

  const limit = bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json({ error: "body_too_large" as const }, 413),
  });

  const profileBody = validator("json", (value, c) => {
    const content = parseProfileInput(value);
    if (!content) return c.json({ error: "invalid_body" as const }, 400);
    return content;
  });

  return new Hono()
    .use("/profiles", etag())
    .use("/profiles/*", etag())
    .get(
      "/profiles",
      validator("query", (value) => ({
        craftId: typeof value.craftId === "string" && value.craftId ? value.craftId : undefined,
        regionId: typeof value.regionId === "string" && value.regionId ? value.regionId : undefined,
      })),
      async (c) => {
        c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
        return c.json(
          { profiles: await deps.profiles.listPublicProfiles(c.req.valid("query")) },
          200,
        );
      },
    )
    .get("/profiles/:profileId", async (c) => {
      const profile = await deps.profiles.getPublicProfile(c.req.param("profileId"));
      if (!profile) return c.json({ error: "profile_not_found" as const }, 404);
      c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
      return c.json({ profile }, 200);
    })
    .get("/me", requireAccount, async (c) => {
      const profile = await deps.profiles.getOwnProfile(c.get("account"));
      if (!profile) return c.json({ error: "profile_not_found" as const }, 404);
      return c.json({ profile }, 200);
    })
    .post("/me", requireAccount, limit, profileBody, async (c) => {
      try {
        const profile = await deps.profiles.createProfile(c.get("account"), c.req.valid("json"));
        return c.json({ profile }, 201);
      } catch (error) {
        return failure(c, error);
      }
    })
    .put("/me", requireAccount, limit, profileBody, async (c) => {
      try {
        const profile = await deps.profiles.updateProfile(c.get("account"), c.req.valid("json"));
        return c.json({ profile }, 200);
      } catch (error) {
        return failure(c, error);
      }
    })
    .post("/me/publication", requireAccount, async (c) => {
      try {
        return c.json({ profile: await deps.profiles.requestPublication(c.get("account")) }, 200);
      } catch (error) {
        return failure(c, error);
      }
    })
    .delete("/me/publication", requireAccount, async (c) => {
      try {
        return c.json({ profile: await deps.profiles.unpublish(c.get("account")) }, 200);
      } catch (error) {
        return failure(c, error);
      }
    });
}

export type ArtisanProfilesRouter = ReturnType<typeof createArtisanProfilesRouter>;
