// Composition root del módulo (docs/architecture/00-principios.md, principio 5).
// apps/api le pasa la conexión Drizzle, la lectura de craft-taxonomy y cómo obtener la cuenta de la sesión:
// así el módulo no importa otros módulos ni la autenticación.
import type { Account, Clock, TaxonomyReader } from "./application/ports";
import { makeProfiles } from "./application/profiles";
import type { Database } from "./infrastructure/database";
import { DrizzleArtisanProfileRepository } from "./infrastructure/DrizzleArtisanProfileRepository";
import { createArtisanProfilesRouter } from "./presentation/router";

export interface ArtisanIdentityDeps {
  db: Database;
  taxonomy: TaxonomyReader;
  resolveAccount(request: Request): Promise<Account | null>;
  clock?: Clock;
}

export function createArtisanIdentityModule(deps: ArtisanIdentityDeps) {
  const profiles = makeProfiles({
    repository: new DrizzleArtisanProfileRepository(deps.db),
    taxonomy: deps.taxonomy,
    clock: deps.clock ?? { now: () => new Date() },
  });
  return {
    router: createArtisanProfilesRouter({ profiles, resolveAccount: deps.resolveAccount }),
    queries: {
      getArtisanProfile: profiles.getPublicProfile,
      getArtisanProfileByAccount: profiles.getOwnProfile,
      getPublicArtisanCards: profiles.getPublicCards,
      listPublishedArtisanIds: profiles.listPublishedProfileIds,
    },
  };
}

export type ArtisanIdentityModule = ReturnType<typeof createArtisanIdentityModule>;
