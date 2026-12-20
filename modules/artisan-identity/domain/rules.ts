// Reglas del perfil sin dependencias: las comparten el dominio y apps/web (vía rules.ts del módulo), para que
// el navegador aplique los mismos límites sin cargar código del servidor.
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

export const REQUIRED_FOR_PUBLICATION: readonly ProfileField[] = [
  "displayName",
  "bio",
  "craftId",
  "regionId",
];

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
