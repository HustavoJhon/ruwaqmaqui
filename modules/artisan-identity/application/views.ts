// Vistas que devuelve el módulo. Los términos de la taxonomía se resuelven a nombre e idioma; un término
// retirado de la taxonomía deja de mostrarse, aunque el perfil conserve su ID.
import type {
  ArtisanProfile,
  ProfileContent,
  ProfileField,
  ProfileStatus,
} from "../domain/profile";
import type { TaxonomyReader, TaxonomyRegion, TaxonomyTerm } from "./ports";

export interface TermRef {
  id: string;
  name: string;
  locale: string;
}

export interface RegionRef extends TermRef {
  countryCode: string;
}

/** Lo que ve cualquiera de un perfil publicado (y el dueño en la vista previa). */
export interface ProfileDisplay {
  displayName: string;
  workshopName: string | null;
  bio: string;
  story: string;
  locale: string;
  craft: TermRef | null;
  techniques: TermRef[];
  materials: TermRef[];
  region: RegionRef | null;
  locality: string;
  community: string;
}

export interface PublicProfileView extends ProfileDisplay {
  id: string;
  publishedAt: string;
}

/** Tarjeta del directorio público. */
export interface ProfileCardView {
  id: string;
  displayName: string;
  workshopName: string | null;
  locale: string;
  craft: TermRef | null;
  region: RegionRef | null;
  locality: string;
}

/** Lo que ve el dueño: el contenido editable (IDs), su presentación y el estado de publicación. */
export interface OwnerProfileView {
  id: string;
  status: ProfileStatus;
  content: ProfileContent;
  display: ProfileDisplay;
  missingForPublication: ProfileField[];
  /** Sin cuenta verificada, solicitar la publicación deja el perfil pendiente. */
  accountVerified: boolean;
  submittedAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

const ref = (t: TaxonomyTerm): TermRef => ({ id: t.id, name: t.name, locale: t.locale });
const regionRef = (t: TaxonomyRegion): RegionRef => ({ ...ref(t), countryCode: t.countryCode });

/** Catálogo de términos para resolver varios perfiles con pocas consultas. */
export async function loadTerms(taxonomy: TaxonomyReader) {
  const [crafts, materials, regions] = await Promise.all([
    taxonomy.listCrafts(),
    taxonomy.listMaterials(),
    taxonomy.listRegions(),
  ]);
  return {
    crafts: new Map(crafts.map((t) => [t.id, t])),
    materials: new Map(materials.map((t) => [t.id, t])),
    regions: new Map(regions.map((t) => [t.id, t])),
  };
}
export type Terms = Awaited<ReturnType<typeof loadTerms>>;

export async function toDisplay(
  profile: ArtisanProfile,
  taxonomy: TaxonomyReader,
  terms?: Terms,
): Promise<ProfileDisplay> {
  const t = terms ?? (await loadTerms(taxonomy));
  const c = profile.content;
  const craft = c.craftId ? t.crafts.get(c.craftId) : undefined;
  const techniques = craft ? await taxonomy.listTechniquesByCraft(craft.id) : [];
  const byId = new Map(techniques.map((x) => [x.id, x]));
  const region = c.regionId ? t.regions.get(c.regionId) : undefined;
  return {
    displayName: c.displayName,
    workshopName: c.workshopName,
    bio: c.bio,
    story: c.story,
    locale: c.locale,
    craft: craft ? ref(craft) : null,
    techniques: c.techniqueIds.flatMap((id) => {
      const x = byId.get(id);
      return x ? [ref(x)] : [];
    }),
    materials: c.materialIds.flatMap((id) => {
      const x = t.materials.get(id);
      return x ? [ref(x)] : [];
    }),
    region: region ? regionRef(region) : null,
    locality: c.locality,
    community: c.community,
  };
}

export function toCard(profile: ArtisanProfile, terms: Terms): ProfileCardView {
  const c = profile.content;
  const craft = c.craftId ? terms.crafts.get(c.craftId) : undefined;
  const region = c.regionId ? terms.regions.get(c.regionId) : undefined;
  return {
    id: profile.id,
    displayName: c.displayName,
    workshopName: c.workshopName,
    locale: c.locale,
    craft: craft ? ref(craft) : null,
    region: region ? regionRef(region) : null,
    locality: c.locality,
  };
}

export async function toOwnerView(
  profile: ArtisanProfile,
  account: { emailVerified: boolean },
  taxonomy: TaxonomyReader,
): Promise<OwnerProfileView> {
  const p = profile.toProps();
  return {
    id: p.id,
    status: p.status,
    content: profile.content,
    display: await toDisplay(profile, taxonomy),
    missingForPublication: profile.missingForPublication,
    accountVerified: account.emailVerified,
    submittedAt: p.submittedAt?.toISOString() ?? null,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    updatedAt: p.updatedAt.toISOString(),
  };
}
