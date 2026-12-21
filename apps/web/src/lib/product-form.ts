// Formulario y presentación de productos: lectura, validación inmediata, precios y textos. Repite los límites
// del módulo (importados de sus reglas sin dependencias); el servidor sigue siendo quien decide.
import {
  AVAILABILITIES,
  type Availability,
  CURRENCIES,
  type Currency,
  isCurrency,
  type Money,
  minorToDecimal,
  parseMoneyInput,
  PRODUCT_LIMITS as L,
  PRODUCT_LOCALES,
  type ProductContent,
  type ProductField,
  type ProductIssue,
  type ProductStatus,
  type PublicationRequirement,
} from "@ruwaqmaqui/catalog/rules";

export { L as PRODUCT_LIMITS, AVAILABILITIES, PRODUCT_LOCALES };
export type { Availability, Currency, Money };

export type ProductErrors = Partial<Record<ProductField, string>>;

export const FIELD_LABELS: Record<ProductField, string> = {
  name: "Name of the piece",
  description: "Description",
  story: "The story behind it",
  locale: "Language you write in",
  categoryId: "Category",
  craftId: "Craft",
  techniqueIds: "Techniques",
  materialIds: "Materials",
  regionId: "Region",
  locality: "Town or city",
  community: "Community",
  price: "Price",
  availability: "Availability",
  stock: "Pieces ready to ship",
  leadTime: "Time to make it",
  images: "Photos",
  altText: "Photo description",
};

export const CURRENCY_NAMES: Record<Currency, string> = {
  PEN: "Peruvian sol",
  USD: "US dollar",
  EUR: "Euro",
  GBP: "British pound",
  CAD: "Canadian dollar",
  AUD: "Australian dollar",
  CHF: "Swiss franc",
  MXN: "Mexican peso",
  BRL: "Brazilian real",
  COP: "Colombian peso",
  BOB: "Bolivian boliviano",
  CLP: "Chilean peso",
  JPY: "Japanese yen",
};
export const CURRENCY_CODES = Object.keys(CURRENCIES) as Currency[];

export const AVAILABILITY_COPY: Record<Availability, { label: string; hint: string }> = {
  ready_to_ship: {
    label: "Ready to ship",
    hint: "The piece is finished and waiting for its buyer.",
  },
  made_to_order: {
    label: "Made to order",
    hint: "You make it once someone orders it.",
  },
};

export const STATUS_COPY: Record<ProductStatus, { label: string; description: string }> = {
  draft: {
    label: "Draft",
    description: "Only you can see this piece. Save as often as you like.",
  },
  published: {
    label: "Published",
    description: "Anyone can find this piece in the catalog.",
  },
  archived: {
    label: "Archived",
    description: "Hidden from the catalog and kept for your records.",
  },
};

const text = (form: FormData, key: string) => String(form.get(key) ?? "");
const ids = (form: FormData, key: string) =>
  form.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");

/** Número entero del formulario: vacío → null; texto que no es entero → NaN (lo marca la validación). */
function integer(form: FormData, key: string): number | null {
  const value = text(form, key).trim();
  if (value === "") return null;
  return /^\d+$/.test(value) ? Number(value) : Number.NaN;
}

/** Lo que el artesano escribió en el precio, para validarlo aparte (el contenido solo lleva unidades menores). */
export interface PriceInput {
  amount: string;
  currency: string;
}

export function readProductForm(form: FormData): { content: ProductContent; price: PriceInput } {
  const price = { amount: text(form, "priceAmount").trim(), currency: text(form, "priceCurrency") };
  const availability = (text(form, "availability") || "ready_to_ship") as Availability;
  const minor =
    price.amount && isCurrency(price.currency)
      ? parseMoneyInput(price.amount, price.currency)
      : null;
  return {
    price,
    content: {
      name: text(form, "name").trim(),
      description: text(form, "description").trim(),
      story: text(form, "story").trim(),
      locale: text(form, "locale") || "es",
      categoryId: text(form, "categoryId") || null,
      craftId: text(form, "craftId") || null,
      techniqueIds: ids(form, "techniqueIds"),
      materialIds: ids(form, "materialIds"),
      regionId: text(form, "regionId") || null,
      locality: text(form, "locality").trim(),
      community: text(form, "community").trim(),
      price:
        minor !== null && isCurrency(price.currency)
          ? { amount: minor, currency: price.currency }
          : null,
      availability,
      stock: availability === "ready_to_ship" ? integer(form, "stock") : null,
      leadTimeMinDays: availability === "made_to_order" ? integer(form, "leadTimeMinDays") : null,
      leadTimeMaxDays: availability === "made_to_order" ? integer(form, "leadTimeMaxDays") : null,
    },
  };
}

export const charCount = (value: string) => [...value].length;

export function validateProduct(c: ProductContent, price: PriceInput): ProductErrors {
  const issues: ProductIssue[] = [];
  const tooLong = (field: ProductField, value: string, limit: number) => {
    if (charCount(value) > limit) issues.push({ field, code: "too_long", limit });
  };
  if (!c.name) issues.push({ field: "name", code: "required" });
  else if (charCount(c.name) < L.nameMin)
    issues.push({ field: "name", code: "too_short", limit: L.nameMin });
  else tooLong("name", c.name, L.nameMax);
  tooLong("description", c.description, L.descriptionMax);
  tooLong("story", c.story, L.storyMax);
  tooLong("locality", c.locality, L.localityMax);
  tooLong("community", c.community, L.communityMax);
  if (c.techniqueIds.length > L.techniquesMax)
    issues.push({ field: "techniqueIds", code: "too_many", limit: L.techniquesMax });
  if (c.materialIds.length > L.materialsMax)
    issues.push({ field: "materialIds", code: "too_many", limit: L.materialsMax });
  if (price.amount && c.price === null) issues.push({ field: "price", code: "invalid" });
  if (c.stock !== null && (Number.isNaN(c.stock) || c.stock > L.stockMax))
    issues.push({ field: "stock", code: "invalid" });
  const days = [c.leadTimeMinDays, c.leadTimeMaxDays];
  if (
    days.some(
      (d) => d !== null && (Number.isNaN(d) || d < L.leadTimeMinDays || d > L.leadTimeMaxDays),
    )
  )
    issues.push({ field: "leadTime", code: "invalid" });
  else if (
    c.leadTimeMinDays !== null &&
    c.leadTimeMaxDays !== null &&
    c.leadTimeMaxDays < c.leadTimeMinDays
  )
    issues.push({ field: "leadTime", code: "invalid" });
  return issuesToErrors(issues);
}

export function issueMessage(issue: ProductIssue): string {
  const label = FIELD_LABELS[issue.field];
  if (issue.field === "price")
    return issue.code === "unsupported_currency"
      ? "Choose one of the listed currencies."
      : issue.code === "too_large"
        ? "This price is too high."
        : "Enter the price as a number, like 120 or 120.50, without thousands separators.";
  if (issue.field === "stock") return `Enter a whole number of pieces, up to ${L.stockMax}.`;
  if (issue.field === "leadTime")
    return `Enter whole days between ${L.leadTimeMinDays} and ${L.leadTimeMaxDays}; the second number can't be smaller than the first.`;
  if (issue.field === "images")
    return issue.code === "too_many"
      ? `A piece can have up to ${issue.limit} photos.`
      : issue.code === "too_large"
        ? issue.limit === L.imageBytesMax
          ? `Photos can be up to ${L.imageBytesMax / 1024 / 1024} MB.`
          : `Photos can be up to ${L.imageSideMax} pixels on each side.`
        : issue.code === "too_small"
          ? `Photos must be at least ${L.imageSideMin} pixels on each side.`
          : "Upload a JPEG, PNG or WebP photo.";
  switch (issue.code) {
    case "required":
      return `Enter the ${label.toLowerCase()}.`;
    case "too_short":
      return `${label} must be at least ${issue.limit} characters.`;
    case "too_long":
      return `${label} can be at most ${issue.limit} characters.`;
    case "too_many":
      return `Choose at most ${issue.limit} ${label.toLowerCase()}.`;
    case "not_in_craft":
      return "Choose techniques from the selected craft.";
    case "unknown_term":
      return `This ${label.toLowerCase()} is no longer available. Choose another one.`;
    default:
      return `Check the ${label.toLowerCase()}.`;
  }
}

export function issuesToErrors(issues: ProductIssue[]): ProductErrors {
  const errors: ProductErrors = {};
  for (const issue of issues) errors[issue.field] ??= issueMessage(issue);
  return errors;
}

const REQUIREMENT_COPY: Record<PublicationRequirement, string> = {
  name: "A name",
  description: `A description of at least ${L.descriptionMin} characters`,
  categoryId: "A category",
  price: "A price",
  stock: "At least one piece ready to ship",
  leadTime: "How long it takes to make",
  images: "At least one photo",
  artisanProfile: "Your artisan profile must be published",
};

export const missingMessages = (missing: PublicationRequirement[]) =>
  missing.map((m) => REQUIREMENT_COPY[m]);

/**
 * Precio con el formato del idioma de la página, a partir del importe exacto en unidades menores (el texto
 * decimal evita la coma flotante). Siempre en la moneda del artesano: no se convierte.
 */
export function formatPrice(price: Money, locale = "en"): string {
  const decimal = minorToDecimal(price.amount, price.currency);
  const digits = CURRENCIES[price.currency];
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: price.currency,
      currencyDisplay: "symbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(decimal as unknown as number);
  } catch {
    return `${price.currency} ${decimal}`;
  }
}

/** El importe para el campo de texto del formulario ("120.50"). */
export const priceToInput = (price: Money | null) =>
  price ? minorToDecimal(price.amount, price.currency) : "";

export function leadTimeText(lead: { minDays: number; maxDays: number } | null): string | null {
  if (!lead) return null;
  if (lead.minDays === lead.maxDays) return lead.minDays === 1 ? "1 day" : `${lead.minDays} days`;
  return `${lead.minDays}–${lead.maxDays} days`;
}

/** Disponibilidad en una frase: "Ready to ship · 3 available", "Made to order in 10–20 days". */
export function availabilityText(p: {
  availability: Availability;
  stock: number | null;
  leadTime: { minDays: number; maxDays: number } | null;
}): string {
  if (p.availability === "made_to_order") {
    const lead = leadTimeText(p.leadTime);
    return lead ? `Made to order in ${lead}` : "Made to order";
  }
  if (p.stock === 0) return "Sold out for now";
  if (p.stock === 1) return "Ready to ship · one of a kind";
  return p.stock === null ? "Ready to ship" : `Ready to ship · ${p.stock} available`;
}

export const paragraphs = (value: string) =>
  value
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
