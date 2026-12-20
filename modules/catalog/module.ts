// Composition root del módulo (docs/architecture/00-principios.md, principio 5).
// apps/api le pasa la conexión Drizzle, el directorio de medios, cómo obtener la cuenta de la sesión y las
// lecturas de artisan-identity y craft-taxonomy: el módulo no importa otros módulos ni la autenticación.
import type {
  Account,
  ArtisanReader,
  Clock,
  MediaStorage,
  TaxonomyReader,
} from "./application/ports";
import { makeCatalog } from "./application/products";
import type { Database } from "./infrastructure/database";
import { DrizzleProductRepository } from "./infrastructure/DrizzleProductRepository";
import { LocalMediaStorage } from "./infrastructure/LocalMediaStorage";
import { createCatalogRouter } from "./presentation/router";

export interface CatalogModuleDeps {
  db: Database;
  /** Directorio de los archivos de imagen (almacenamiento local), o un almacenamiento propio. */
  media: { directory: string } | { storage: MediaStorage };
  /** Ruta pública en la que se monta el router: las URL de las imágenes cuelgan de ella. */
  basePath: string;
  artisans: ArtisanReader;
  taxonomy: TaxonomyReader;
  resolveAccount(request: Request): Promise<Account | null>;
  clock?: Clock;
}

export function createCatalogModule(deps: CatalogModuleDeps) {
  const catalog = makeCatalog({
    repository: new DrizzleProductRepository(deps.db),
    storage:
      "storage" in deps.media ? deps.media.storage : new LocalMediaStorage(deps.media.directory),
    artisans: deps.artisans,
    taxonomy: deps.taxonomy,
    clock: deps.clock ?? { now: () => new Date() },
    mediaBaseUrl: `${deps.basePath}/media`,
  });
  return {
    router: createCatalogRouter({ catalog, resolveAccount: deps.resolveAccount }),
    queries: { searchCatalog: catalog.searchCatalog, getPublicProduct: catalog.getPublicProduct },
  };
}

export type CatalogModule = ReturnType<typeof createCatalogModule>;
