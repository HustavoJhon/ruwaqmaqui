// Contrato público de modules/artisan-identity (docs/architecture/04-contratos/artisan-identity.md).
// Pendiente del contrato: los eventos PerfilDeArtesanoCreado y PerfilActualizado (packages/events no existe
// todavía) y el nivel de verificación de provenance-trust (EPIC-05).
export { createArtisanIdentityModule, type ArtisanIdentityModule } from "./module";
export type { Account, TaxonomyReader } from "./application/ports";
export type {
  OwnerProfileView,
  ProfileCardView,
  ProfileDisplay,
  PublicProfileView,
  RegionRef,
  TermRef,
} from "./application/views";
export {
  PROFILE_LIMITS,
  PROFILE_LOCALES,
  REQUIRED_FOR_PUBLICATION,
  type ProfileContent,
  type ProfileField,
  type ProfileIssue,
  type ProfileIssueCode,
  type ProfileStatus,
} from "./domain/profile";
export type { ArtisanProfilesRouter } from "./presentation/router";
