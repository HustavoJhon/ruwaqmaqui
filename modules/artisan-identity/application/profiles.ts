// Commands y queries de artisan-identity (contrato: createArtisanProfile, updateArtisanProfile,
// getArtisanProfile, getArtisanProfileByAccount; más publicar/despublicar y el directorio público).
//
// Permisos: todo Command recibe la cuenta autenticada y actúa solo sobre el perfil de esa cuenta. No hay
// forma de dirigir un Command a otro perfil, y no existe todavía ningún rol administrativo (EPIC-06).
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import {
  ArtisanProfile,
  InvalidProfileError,
  type ProfileContent,
  type ProfileIssue,
  normalizeContent,
} from "../domain/profile";
import {
  type Account,
  type ArtisanProfileRepository,
  type Clock,
  type DirectoryFilter,
  ProfileNotFoundError,
  type TaxonomyReader,
} from "./ports";
import {
  loadTerms,
  type OwnerProfileView,
  type ProfileCardView,
  type PublicProfileView,
  toCard,
  toDisplay,
  toOwnerView,
} from "./views";

export interface ProfileDeps {
  repository: ArtisanProfileRepository;
  taxonomy: TaxonomyReader;
  clock: Clock;
}

export const DIRECTORY_LIMIT = 60;

/** Comprueba que los términos elegidos existen y que las técnicas son del oficio elegido. */
async function assertTermsExist(content: ProfileContent, taxonomy: TaxonomyReader) {
  const issues: ProfileIssue[] = [];
  const terms = await loadTerms(taxonomy);
  if (content.craftId && !terms.crafts.has(content.craftId))
    issues.push({ field: "craftId", code: "unknown_term" });
  if (content.techniqueIds.length > 0) {
    const allowed =
      content.craftId && terms.crafts.has(content.craftId)
        ? new Set((await taxonomy.listTechniquesByCraft(content.craftId)).map((t) => t.id))
        : new Set<string>();
    if (content.techniqueIds.some((id) => !allowed.has(id)))
      issues.push({ field: "techniqueIds", code: "not_in_craft" });
  }
  if (content.materialIds.some((id) => !terms.materials.has(id)))
    issues.push({ field: "materialIds", code: "unknown_term" });
  if (content.regionId && !terms.regions.has(content.regionId))
    issues.push({ field: "regionId", code: "unknown_term" });
  if (issues.length > 0) throw new InvalidProfileError(issues);
}

async function validContent(input: ProfileContent, taxonomy: TaxonomyReader) {
  const content = normalizeContent(input);
  await assertTermsExist(content, taxonomy);
  return content;
}

async function ownProfile(deps: ProfileDeps, account: Account) {
  const profile = await deps.repository.findByAccount(account.id);
  if (!profile) throw new ProfileNotFoundError();
  return profile;
}

export function makeProfiles(deps: ProfileDeps) {
  const view = (profile: ArtisanProfile, account: Account) =>
    toOwnerView(profile, account, deps.taxonomy);

  return {
    /** getArtisanProfileByAccount: el perfil de la cuenta que pregunta, en cualquier estado. */
    async getOwnProfile(account: Account): Promise<OwnerProfileView | null> {
      const profile = await deps.repository.findByAccount(account.id);
      return profile ? view(profile, account) : null;
    },

    /** createArtisanProfile: siempre como borrador. Una cuenta tiene como máximo un perfil. */
    async createProfile(account: Account, input: ProfileContent): Promise<OwnerProfileView> {
      const content = await validContent(input, deps.taxonomy);
      const profile = ArtisanProfile.create({
        accountId: account.id,
        content,
        now: deps.clock.now(),
      });
      await deps.repository.insert(profile);
      return view(profile, account);
    },

    /** updateArtisanProfile: reemplaza el contenido editable del perfil propio. */
    async updateProfile(account: Account, input: ProfileContent): Promise<OwnerProfileView> {
      const profile = await ownProfile(deps, account);
      const content = await validContent(input, deps.taxonomy);
      const next = profile.withContent(content, deps.clock.now());
      await deps.repository.update(next);
      return view(next, account);
    },

    /** Publica el perfil propio, o lo deja pendiente si la cuenta no está verificada. */
    async requestPublication(account: Account): Promise<OwnerProfileView> {
      const profile = await ownProfile(deps, account);
      const next = profile.requestPublication({
        accountVerified: account.emailVerified,
        now: deps.clock.now(),
      });
      if (next !== profile) await deps.repository.update(next);
      return view(next, account);
    },

    /** Retira el perfil propio de la vista pública (o la solicitud pendiente): vuelve a borrador. */
    async unpublish(account: Account): Promise<OwnerProfileView> {
      const profile = await ownProfile(deps, account);
      const next = profile.unpublish(deps.clock.now());
      await deps.repository.update(next);
      return view(next, account);
    },

    /** getArtisanProfile: solo perfiles publicados; cualquier otro estado es "no encontrado". */
    async getPublicProfile(profileId: string): Promise<PublicProfileView | null> {
      if (!UUID_V7_PATTERN.test(profileId)) return null;
      const profile = await deps.repository.findPublishedById(profileId);
      if (!profile) return null;
      return {
        id: profile.id,
        ...(await toDisplay(profile, deps.taxonomy)),
        publishedAt: profile.toProps().publishedAt?.toISOString() ?? "",
      };
    },

    /** Fichas públicas de varios artesanos (solo los publicados), para mostrarlos junto a sus productos. */
    async getPublicCards(profileIds: string[]): Promise<ProfileCardView[]> {
      const ids = [...new Set(profileIds)].filter((id) => UUID_V7_PATTERN.test(id));
      if (ids.length === 0) return [];
      const profiles = await deps.repository.findPublishedByIds(ids);
      if (profiles.length === 0) return [];
      const terms = await loadTerms(deps.taxonomy);
      return profiles.map((p) => toCard(p, terms));
    },

    /** IDs de los perfiles publicados: otros módulos ocultan con ellos lo de artesanos no publicados. */
    listPublishedProfileIds: () => deps.repository.listPublishedIds(),

    /**
     * Directorio público: perfiles publicados, los más recientes primero, filtrables por oficio y región.
     * Un filtro con un ID mal formado no coincide con nada.
     */
    async listPublicProfiles(filter: DirectoryFilter = {}): Promise<ProfileCardView[]> {
      const ids = Object.values(filter).filter((v): v is string => v !== undefined);
      if (ids.some((id) => !UUID_V7_PATTERN.test(id))) return [];
      const profiles = await deps.repository.listPublished(DIRECTORY_LIMIT, filter);
      if (profiles.length === 0) return [];
      const terms = await loadTerms(deps.taxonomy);
      return profiles.map((p) => toCard(p, terms));
    },
  };
}

export type Profiles = ReturnType<typeof makeProfiles>;
