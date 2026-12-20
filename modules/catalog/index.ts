// Contrato público de modules/catalog (docs/architecture/04-contratos/catalog.md).
// Pendiente del contrato: Tienda y Colección (dependen del nivel de verificación de provenance-trust, EPIC-05),
// variantes, reservas de stock (commerce) y eventos (packages/events no existe todavía).
export { createCatalogModule, type CatalogModule, type CatalogModuleDeps } from "./module";
export type {
  Account,
  ArtisanCard,
  ArtisanReader,
  CatalogQuery,
  MediaStorage,
  TaxonomyReader,
} from "./application/ports";
export type { CatalogPage } from "./application/products";
export type {
  ImageView,
  LeadTime,
  OwnerProductSummary,
  OwnerProductView,
  ProductCardView,
  ProductDisplay,
  PublicProductView,
} from "./application/views";
export type {
  Availability,
  Currency,
  Money,
  ProductContent,
  ProductField,
  ProductIssue,
  ProductIssueCode,
  ProductStatus,
  PublicationRequirement,
} from "./domain/rules";
export type { CatalogRouter } from "./presentation/router";
