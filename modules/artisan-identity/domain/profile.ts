// Dominio de artisan-identity (EPIC-03): el Perfil de Artesano, la identidad pública que pertenece al artesano.
//
// Invariantes (docs/architecture/04-contratos/artisan-identity.md, docs/product/artisan-stories.md):
// - Un perfil por cuenta; el ID (UUIDv7) y la cuenta no cambian nunca.
// - Estados: draft → pending_verification → published. Un borrador se puede crear y editar siempre; para
//   salir de borrador debe estar completo (REQUIRED_FOR_PUBLICATION) y solo se publica con la cuenta
//   verificada. Sin verificación, queda pendiente y no es público.
// - Un perfil pendiente o publicado no puede quedar incompleto al editarlo.
// - Oficio, técnicas, materiales y región se referencian por ID de craft-taxonomy (la aplicación comprueba
//   que existen); la biografía y la historia guardan su idioma original (ADR-0004).
// Los errores llevan códigos por campo, no mensajes: cada interfaz los presenta en su idioma.
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";

export const PROFILE_STATUSES = ["draft", "pending_verification", "published"] as const;
export type ProfileStatus = (typeof PROFILE_STATUSES)[number];

export const PROFILE_LIMITS = {
  displayNameMin: 2,
  displayNameMax: 80,
  workshopNameMax: 120,
  bioMin: 20,
  bioMax: 600,
  storyMax: 5000,
  localityMax: 120,
  communityMax: 120,
  techniquesMax: 12,
  materialsMax: 15,
} as const;

/** Idiomas en los que se puede escribir el perfil (BCP 47). Ampliable sin migración. */
export const PROFILE_LOCALES = ["es", "qu", "ay", "en"] as const;

export type ProfileField =
  | "displayName"
  | "workshopName"
  | "bio"
  | "story"
  | "locale"
  | "craftId"
  | "techniqueIds"
  | "materialIds"
  | "regionId"
  | "locality"
  | "community";

export type ProfileIssueCode =
  | "required"
  | "too_short"
  | "too_long"
  | "too_many"
  | "invalid"
  | "unknown_term"
  | "not_in_craft";

export interface ProfileIssue {
  field: ProfileField;
  code: ProfileIssueCode;
  /** Longitud o cantidad máxima/mínima aplicable, para que la interfaz la muestre. */
  limit?: number;
}

/** Datos del perfil que edita el artesano. */
export interface ProfileContent {
  displayName: string;
  workshopName: string | null;
  bio: string;
  story: string;
  locale: string;
  craftId: string | null;
  techniqueIds: string[];
  materialIds: string[];
  regionId: string | null;
  locality: string;
  community: string;
}

export interface ArtisanProfileProps extends ProfileContent {
  id: string;
  accountId: string;
  status: ProfileStatus;
  submittedAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Datos inválidos: todos los problemas encontrados a la vez. */
export class InvalidProfileError extends Error {
  override name = "InvalidProfileError";
  constructor(readonly issues: ProfileIssue[]) {
    super(`Perfil inválido: ${issues.map((i) => `${i.field}:${i.code}`).join(", ")}`);
  }
}

/** Cambio de estado no permitido. `missing` enumera lo que falta para salir de borrador. */
export class ProfileStateError extends Error {
  override name = "ProfileStateError";
  constructor(
    readonly code: "incomplete" | "not_published",
    readonly missing: ProfileField[] = [],
  ) {
    super(
      code === "incomplete"
        ? `Perfil incompleto: ${missing.join(", ")}`
        : "El perfil no está publicado.",
    );
  }
}

export const REQUIRED_FOR_PUBLICATION: readonly ProfileField[] = [
  "displayName",
  "bio",
  "craftId",
  "regionId",
];

const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
const multiLine = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
const length = (value: string) => [...value].length;

/** Normaliza y valida el contenido. Lanza InvalidProfileError con todos los problemas. */
export function normalizeContent(input: ProfileContent): ProfileContent {
  const issues: ProfileIssue[] = [];
  const L = PROFILE_LIMITS;

  const displayName = oneLine(input.displayName);
  if (!displayName) issues.push({ field: "displayName", code: "required" });
  else if (length(displayName) < L.displayNameMin)
    issues.push({ field: "displayName", code: "too_short", limit: L.displayNameMin });
  else if (length(displayName) > L.displayNameMax)
    issues.push({ field: "displayName", code: "too_long", limit: L.displayNameMax });

  const workshopName = input.workshopName === null ? null : oneLine(input.workshopName) || null;
  if (workshopName && length(workshopName) > L.workshopNameMax)
    issues.push({ field: "workshopName", code: "too_long", limit: L.workshopNameMax });

  const bio = multiLine(input.bio);
  if (length(bio) > L.bioMax) issues.push({ field: "bio", code: "too_long", limit: L.bioMax });
  const story = multiLine(input.story);
  if (length(story) > L.storyMax)
    issues.push({ field: "story", code: "too_long", limit: L.storyMax });

  if (!LOCALE_PATTERN.test(input.locale)) issues.push({ field: "locale", code: "invalid" });

  const id = (field: ProfileField, value: string | null) => {
    if (value === null || value === "") return null;
    if (!UUID_V7_PATTERN.test(value)) {
      issues.push({ field, code: "invalid" });
      return null;
    }
    return value;
  };
  const ids = (field: ProfileField, values: string[], max: number) => {
    const unique = [...new Set(values)];
    if (unique.some((v) => !UUID_V7_PATTERN.test(v))) issues.push({ field, code: "invalid" });
    else if (unique.length > max) issues.push({ field, code: "too_many", limit: max });
    return unique;
  };

  const craftId = id("craftId", input.craftId);
  const techniqueIds = ids("techniqueIds", input.techniqueIds, L.techniquesMax);
  const materialIds = ids("materialIds", input.materialIds, L.materialsMax);
  const regionId = id("regionId", input.regionId);

  const locality = oneLine(input.locality);
  if (length(locality) > L.localityMax)
    issues.push({ field: "locality", code: "too_long", limit: L.localityMax });
  const community = oneLine(input.community);
  if (length(community) > L.communityMax)
    issues.push({ field: "community", code: "too_long", limit: L.communityMax });

  const content: ProfileContent = {
    displayName,
    workshopName,
    bio,
    story,
    locale: input.locale,
    craftId,
    techniqueIds,
    materialIds,
    regionId,
    locality,
    community,
  };
  if (issues.length > 0) throw new InvalidProfileError(issues);
  return content;
}

/** Lo que falta para poder salir de borrador (vacío si está completo). */
export function missingForPublication(content: ProfileContent): ProfileField[] {
  const missing: ProfileField[] = [];
  if (!content.displayName) missing.push("displayName");
  if (length(content.bio) < PROFILE_LIMITS.bioMin) missing.push("bio");
  if (!content.craftId) missing.push("craftId");
  if (!content.regionId) missing.push("regionId");
  return missing;
}

export class ArtisanProfile {
  private constructor(private readonly props: Readonly<ArtisanProfileProps>) {
    Object.freeze(this);
  }

  /** Perfil nuevo de una cuenta: siempre empieza como borrador. */
  static create(input: { accountId: string; content: ProfileContent; now: Date }): ArtisanProfile {
    if (!input.accountId) throw new Error("Un perfil siempre pertenece a una cuenta.");
    return new ArtisanProfile({
      ...normalizeContent(input.content),
      id: generateId(),
      accountId: input.accountId,
      status: "draft",
      submittedAt: null,
      publishedAt: null,
      createdAt: input.now,
      updatedAt: input.now,
    });
  }

  /** Perfil existente (persistencia). Valida igual que `create`. */
  static restore(props: ArtisanProfileProps): ArtisanProfile {
    if (!UUID_V7_PATTERN.test(props.id)) throw new Error("El id del perfil debe ser un UUIDv7.");
    if (!PROFILE_STATUSES.includes(props.status)) throw new Error("Estado de perfil desconocido.");
    return new ArtisanProfile({ ...props, ...normalizeContent(props) });
  }

  get id() {
    return this.props.id;
  }
  get accountId() {
    return this.props.accountId;
  }
  get status() {
    return this.props.status;
  }
  get content(): ProfileContent {
    const {
      id: _i,
      accountId: _a,
      status: _s,
      submittedAt: _sa,
      publishedAt: _p,
      createdAt: _c,
      updatedAt: _u,
      ...content
    } = this.props;
    return {
      ...content,
      techniqueIds: [...content.techniqueIds],
      materialIds: [...content.materialIds],
    };
  }
  get missingForPublication(): ProfileField[] {
    return missingForPublication(this.props);
  }

  /** Nuevo contenido. Un perfil pendiente o publicado no puede quedar incompleto. */
  withContent(content: ProfileContent, now: Date): ArtisanProfile {
    const next = normalizeContent(content);
    if (this.props.status !== "draft") {
      const missing = missingForPublication(next);
      if (missing.length > 0) throw new ProfileStateError("incomplete", missing);
    }
    return new ArtisanProfile({ ...this.props, ...next, updatedAt: now });
  }

  /**
   * Solicita publicar. Completo y con la cuenta verificada → publicado; sin verificar → pendiente de
   * verificación. Repetirla sobre un perfil publicado no cambia nada.
   */
  requestPublication(input: { accountVerified: boolean; now: Date }): ArtisanProfile {
    if (this.props.status === "published") return this;
    const missing = this.missingForPublication;
    if (missing.length > 0) throw new ProfileStateError("incomplete", missing);
    const submittedAt = this.props.submittedAt ?? input.now;
    if (!input.accountVerified)
      return new ArtisanProfile({
        ...this.props,
        status: "pending_verification",
        submittedAt,
        updatedAt: input.now,
      });
    return new ArtisanProfile({
      ...this.props,
      status: "published",
      submittedAt,
      publishedAt: input.now,
      updatedAt: input.now,
    });
  }

  /** Vuelve a borrador: deja de ser público (o retira la solicitud pendiente). */
  unpublish(now: Date): ArtisanProfile {
    if (this.props.status === "draft") throw new ProfileStateError("not_published");
    return new ArtisanProfile({
      ...this.props,
      status: "draft",
      submittedAt: null,
      publishedAt: null,
      updatedAt: now,
    });
  }

  toProps(): ArtisanProfileProps {
    return { ...this.props, ...this.content };
  }
}
