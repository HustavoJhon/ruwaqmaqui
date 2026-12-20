// Dobles de prueba de la capa de aplicación: repositorio en memoria y taxonomía fija. Solo para pruebas.
import { generateId } from "@ruwaqmaqui/core";
import type { ArtisanProfile, ProfileContent } from "../domain/profile";
import {
  type ArtisanProfileRepository,
  type DirectoryFilter,
  ProfileAlreadyExistsError,
  type TaxonomyReader,
} from "./ports";

export class InMemoryProfileRepository implements ArtisanProfileRepository {
  readonly rows = new Map<string, ArtisanProfile>();

  async findByAccount(accountId: string) {
    return [...this.rows.values()].find((p) => p.accountId === accountId) ?? null;
  }
  async findPublishedById(profileId: string) {
    const p = this.rows.get(profileId);
    return p && p.status === "published" ? p : null;
  }
  async listPublished(limit: number, filter: DirectoryFilter = {}) {
    return [...this.rows.values()]
      .filter((p) => p.status === "published")
      .filter((p) => !filter.craftId || p.content.craftId === filter.craftId)
      .filter((p) => !filter.regionId || p.content.regionId === filter.regionId)
      .sort((a, b) => Number(b.toProps().publishedAt) - Number(a.toProps().publishedAt))
      .slice(0, limit);
  }
  async findPublishedByIds(profileIds: string[]) {
    return profileIds.flatMap((id) => {
      const p = this.rows.get(id);
      return p && p.status === "published" ? [p] : [];
    });
  }
  async listPublishedIds() {
    return [...this.rows.values()].filter((p) => p.status === "published").map((p) => p.id);
  }
  async insert(profile: ArtisanProfile) {
    if (await this.findByAccount(profile.accountId)) throw new ProfileAlreadyExistsError();
    this.rows.set(profile.id, profile);
  }
  async update(profile: ArtisanProfile) {
    this.rows.set(profile.id, profile);
  }
}

const term = (name: string, slug: string) => ({ id: generateId(), slug, name, locale: "es" });

/** Taxonomía pequeña y fija: dos oficios con sus técnicas, materiales y regiones. */
export function fakeTaxonomy() {
  const ceramica = term("Cerámica", "ceramica");
  const textileria = term("Textilería", "textileria");
  const torno = { ...term("Torno", "torno"), craftId: ceramica.id };
  const paleteado = { ...term("Paleteado", "paleteado"), craftId: ceramica.id };
  const telar = { ...term("Telar de cintura", "telar-de-cintura"), craftId: textileria.id };
  const arcilla = term("Arcilla", "arcilla");
  const alpaca = term("Fibra de alpaca", "fibra-de-alpaca");
  const cusco = { ...term("Cusco", "cusco"), countryCode: "PE" };
  const puno = { ...term("Puno", "puno"), countryCode: "PE" };
  const terms = { ceramica, textileria, torno, paleteado, telar, arcilla, alpaca, cusco, puno };
  const reader: TaxonomyReader = {
    listCrafts: async () => [ceramica, textileria],
    listTechniquesByCraft: async (craftId) =>
      [torno, paleteado, telar].filter((t) => t.craftId === craftId),
    listMaterials: async () => [arcilla, alpaca],
    listRegions: async () => [cusco, puno],
  };
  return { reader, terms };
}

export const emptyContent = (overrides: Partial<ProfileContent> = {}): ProfileContent => ({
  displayName: "Taller Qori",
  workshopName: null,
  bio: "",
  story: "",
  locale: "es",
  craftId: null,
  techniqueIds: [],
  materialIds: [],
  regionId: null,
  locality: "",
  community: "",
  ...overrides,
});
