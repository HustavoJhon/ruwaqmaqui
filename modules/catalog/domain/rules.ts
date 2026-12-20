// Reglas del producto sin dependencias: las comparten el dominio y apps/web (vía rules.ts del módulo), para que el
// navegador aplique los mismos límites, monedas y cálculos de precio sin cargar código del servidor.

export const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const AVAILABILITIES = ["ready_to_ship", "made_to_order"] as const;
export type Availability = (typeof AVAILABILITIES)[number];

export const PRODUCT_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  descriptionMin: 20,
  descriptionMax: 2000,
  storyMax: 5000,
  localityMax: 120,
  communityMax: 120,
  techniquesMax: 12,
  materialsMax: 15,
  stockMax: 100_000,
  leadTimeMinDays: 1,
  leadTimeMaxDays: 365,
  imagesMax: 8,
  imageBytesMax: 5 * 1024 * 1024,
  imageSideMin: 200,
  imageSideMax: 12_000,
  altTextMax: 250,
  /** Importe máximo en unidades menores (10 000 millones): basta para cualquier pieza, sin perder precisión. */
  priceMinorMax: 10_000_000_000,
} as const;

/** Idiomas en los que se puede escribir la ficha (BCP 47), los mismos que el perfil. */
export const PRODUCT_LOCALES = ["es", "qu", "ay", "en"] as const;

/**
 * Monedas en las que el artesano puede fijar su precio base (ISO 4217) y sus decimales (unidades menores).
 * Es la moneda del vendedor, no la de pago: la de pago y el tipo de cambio los decide commerce (ADR-0004).
 */
export const CURRENCIES = {
  PEN: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  CHF: 2,
  MXN: 2,
  BRL: 2,
  COP: 2,
  BOB: 2,
  CLP: 0,
  JPY: 0,
} as const satisfies Record<string, number>;
export type Currency = keyof typeof CURRENCIES;

export const isCurrency = (value: string): value is Currency =>
  Object.prototype.hasOwnProperty.call(CURRENCIES, value);

export interface Money {
  /** Importe entero en unidades menores de la moneda (céntimos; yenes en JPY). */
  amount: number;
  currency: Currency;
}

/**
 * Convierte el texto que escribe el artesano ("120", "120.5", "120,50") en unidades menores, sin aritmética de
 * coma flotante. Devuelve null si no es un importe válido para esa moneda (más decimales de los que tiene,
 * separadores de miles, signos, cero o excesivo).
 */
export function parseMoneyInput(text: string, currency: Currency): number | null {
  const digits = CURRENCIES[currency];
  const match = /^(\d{1,12})(?:[.,](\d+))?$/.exec(text.trim());
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  if (fraction.length > digits) return null;
  const minor = Number(`${whole}${fraction.padEnd(digits, "0")}`);
  if (!Number.isSafeInteger(minor) || minor <= 0 || minor > PRODUCT_LIMITS.priceMinorMax)
    return null;
  return minor;
}

/** Importe en unidades menores como texto decimal ("12050" en PEN → "120.50"), sin coma flotante. */
export function minorToDecimal(amount: number, currency: Currency): string {
  const digits = CURRENCIES[currency];
  if (digits === 0) return String(amount);
  const text = String(amount).padStart(digits + 1, "0");
  return `${text.slice(0, -digits)}.${text.slice(-digits)}`;
}

/** Texto para buscar: minúsculas, sin tildes ni diéresis y con espacios simples ("Cerámica" → "ceramica"). */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export type ProductField =
  | "name"
  | "description"
  | "story"
  | "locale"
  | "categoryId"
  | "craftId"
  | "techniqueIds"
  | "materialIds"
  | "regionId"
  | "locality"
  | "community"
  | "price"
  | "availability"
  | "stock"
  | "leadTime"
  | "images"
  | "altText";

export type ProductIssueCode =
  | "required"
  | "too_short"
  | "too_long"
  | "too_many"
  | "too_small"
  | "too_large"
  | "invalid"
  | "unknown_term"
  | "not_in_craft"
  | "unsupported_currency";

export interface ProductIssue {
  field: ProductField;
  code: ProductIssueCode;
  limit?: number;
}

/** Datos de la ficha que edita el artesano. */
export interface ProductContent {
  name: string;
  description: string;
  story: string;
  locale: string;
  categoryId: string | null;
  craftId: string | null;
  techniqueIds: string[];
  materialIds: string[];
  regionId: string | null;
  locality: string;
  community: string;
  price: Money | null;
  availability: Availability;
  /** Unidades disponibles (solo `ready_to_ship`). */
  stock: number | null;
  /** Plazo de producción en días (solo `made_to_order`). */
  leadTimeMinDays: number | null;
  leadTimeMaxDays: number | null;
}

/** Lo que falta para publicar: campos de la ficha, fotos o el perfil del artesano. */
export type PublicationRequirement =
  | "name"
  | "description"
  | "categoryId"
  | "price"
  | "stock"
  | "leadTime"
  | "images"
  | "artisanProfile";
