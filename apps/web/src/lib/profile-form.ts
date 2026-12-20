// Formulario del perfil de artesano: lectura, validación inmediata y textos. Repite los límites del módulo
// (importados de sus reglas sin dependencias); el servidor sigue siendo quien decide.
import {
  PROFILE_LIMITS as L,
  PROFILE_LOCALES,
  type ProfileContent,
  type ProfileField,
  type ProfileIssue,
  type ProfileStatus,
} from "@ruwaqmaqui/artisan-identity/rules";

export { L as PROFILE_LIMITS };

export type ProfileErrors = Partial<Record<ProfileField, string>>;

export const FIELD_LABELS: Record<ProfileField, string> = {
  displayName: "Public name",
  workshopName: "Workshop name",
  bio: "Short biography",
  story: "Your story",
  locale: "Language you write in",
  craftId: "Main craft",
  techniqueIds: "Techniques",
  materialIds: "Materials",
  regionId: "Region",
  locality: "Town or city",
  community: "Community of origin",
};

export const LOCALE_NAMES: Record<(typeof PROFILE_LOCALES)[number], string> = {
  es: "Spanish",
  qu: "Quechua",
  ay: "Aymara",
  en: "English",
};
export const LOCALES = PROFILE_LOCALES;

export const STATUS_COPY: Record<ProfileStatus, { label: string; description: string }> = {
  draft: {
    label: "Draft",
    description: "Only you can see this profile. Save as often as you like.",
  },
  pending_verification: {
    label: "Pending verification",
    description:
      "Your profile is ready, but it will stay private until your email address is verified.",
  },
  published: {
    label: "Published",
    description: "Anyone can find your profile in the artisan directory.",
  },
};

const text = (form: FormData, key: string) => String(form.get(key) ?? "");
const ids = (form: FormData, key: string) =>
  form.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");

export function readProfileForm(form: FormData): ProfileContent {
  const workshopName = text(form, "workshopName").trim();
  return {
    displayName: text(form, "displayName").trim(),
    workshopName: workshopName || null,
    bio: text(form, "bio").trim(),
    story: text(form, "story").trim(),
    locale: text(form, "locale") || "es",
    craftId: text(form, "craftId") || null,
    techniqueIds: ids(form, "techniqueIds"),
    materialIds: ids(form, "materialIds"),
    regionId: text(form, "regionId") || null,
    locality: text(form, "locality").trim(),
    community: text(form, "community").trim(),
  };
}

/** Longitud tal como la percibe quien escribe (tildes, ñ y emojis cuentan uno). */
export const charCount = (value: string) => [...value].length;

export function validateProfile(c: ProfileContent): ProfileErrors {
  const issues: ProfileIssue[] = [];
  const tooLong = (field: ProfileField, value: string, limit: number) => {
    if (charCount(value) > limit) issues.push({ field, code: "too_long", limit });
  };
  if (!c.displayName) issues.push({ field: "displayName", code: "required" });
  else if (charCount(c.displayName) < L.displayNameMin)
    issues.push({ field: "displayName", code: "too_short", limit: L.displayNameMin });
  else tooLong("displayName", c.displayName, L.displayNameMax);
  tooLong("workshopName", c.workshopName ?? "", L.workshopNameMax);
  tooLong("bio", c.bio, L.bioMax);
  tooLong("story", c.story, L.storyMax);
  tooLong("locality", c.locality, L.localityMax);
  tooLong("community", c.community, L.communityMax);
  if (c.techniqueIds.length > L.techniquesMax)
    issues.push({ field: "techniqueIds", code: "too_many", limit: L.techniquesMax });
  if (c.materialIds.length > L.materialsMax)
    issues.push({ field: "materialIds", code: "too_many", limit: L.materialsMax });
  return issuesToErrors(issues);
}

export function issueMessage(issue: ProfileIssue): string {
  const label = FIELD_LABELS[issue.field];
  switch (issue.code) {
    case "required":
      return `Enter your ${label.toLowerCase()}.`;
    case "too_short":
      return `${label} must be at least ${issue.limit} characters.`;
    case "too_long":
      return `${label} can be at most ${issue.limit} characters.`;
    case "too_many":
      return `Choose at most ${issue.limit} ${label.toLowerCase()}.`;
    case "not_in_craft":
      return "Choose techniques from your main craft.";
    case "unknown_term":
      return `This ${label.toLowerCase()} is no longer available. Choose another one.`;
    case "invalid":
      return `Check your ${label.toLowerCase()}.`;
  }
}

/** Un mensaje por campo (el primero que se encuentre). */
export function issuesToErrors(issues: ProfileIssue[]): ProfileErrors {
  const errors: ProfileErrors = {};
  for (const issue of issues) errors[issue.field] ??= issueMessage(issue);
  return errors;
}

/** Qué falta para publicar, en frases cortas. */
export function missingMessages(missing: ProfileField[]): string[] {
  return missing.map((field) =>
    field === "bio"
      ? `A short biography of at least ${L.bioMin} characters`
      : field === "craftId"
        ? "Your main craft"
        : field === "regionId"
          ? "Your region"
          : FIELD_LABELS[field],
  );
}

/** Parte la historia en párrafos (líneas en blanco). */
export const paragraphs = (value: string) =>
  value
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
