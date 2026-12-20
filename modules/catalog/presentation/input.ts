// Lectura de los cuerpos y consultas de la API: solo forma y tipos. Las reglas (longitudes, monedas, IDs,
// taxonomía) las aplican el dominio y la aplicación, que devuelven errores por campo.
import type { CatalogQuery } from "../application/ports";
import type { Availability, ProductContent } from "../domain/rules";

const MAX_IDS = 100;

class ShapeError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Contenido de crear/editar producto, o null si el cuerpo no tiene la forma esperada. El precio viaja en
 * unidades menores ({ amount: 12050, currency: "PEN" }), nunca como decimal.
 */
export function parseProductInput(value: unknown): ProductContent | null {
  if (!isObject(value)) return null;
  const text = (key: string, fallback = ""): string => {
    const v = value[key];
    if (v === undefined) return fallback;
    if (typeof v !== "string") throw new ShapeError(key);
    return v;
  };
  const nullableText = (key: string): string | null => {
    const v = value[key];
    if (v === undefined || v === null || v === "") return null;
    if (typeof v !== "string") throw new ShapeError(key);
    return v;
  };
  const idList = (key: string): string[] => {
    const v = value[key];
    if (v === undefined) return [];
    if (!Array.isArray(v) || v.length > MAX_IDS || v.some((x) => typeof x !== "string"))
      throw new ShapeError(key);
    return v as string[];
  };
  const nullableNumber = (key: string): number | null => {
    const v = value[key];
    if (v === undefined || v === null) return null;
    if (typeof v !== "number" || !Number.isFinite(v)) throw new ShapeError(key);
    return v;
  };
  const price = () => {
    const v = value.price;
    if (v === undefined || v === null) return null;
    if (!isObject(v) || typeof v.amount !== "number" || typeof v.currency !== "string")
      throw new ShapeError("price");
    return { amount: v.amount, currency: v.currency as never };
  };

  try {
    if (typeof value.name !== "string") throw new ShapeError("name");
    return {
      name: value.name,
      description: text("description"),
      story: text("story"),
      locale: text("locale", "es"),
      categoryId: nullableText("categoryId"),
      craftId: nullableText("craftId"),
      techniqueIds: idList("techniqueIds"),
      materialIds: idList("materialIds"),
      regionId: nullableText("regionId"),
      locality: text("locality"),
      community: text("community"),
      price: price(),
      availability: text("availability", "ready_to_ship") as Availability,
      stock: nullableNumber("stock"),
      leadTimeMinDays: nullableNumber("leadTimeMinDays"),
      leadTimeMaxDays: nullableNumber("leadTimeMaxDays"),
    };
  } catch (error) {
    if (error instanceof ShapeError) return null;
    throw error;
  }
}

/** Lista de IDs para reordenar la galería, o null. */
export function parseImageOrder(value: unknown): string[] | null {
  if (!isObject(value) || !Array.isArray(value.imageIds)) return null;
  const ids = value.imageIds;
  if (ids.length > MAX_IDS || ids.some((x) => typeof x !== "string")) return null;
  return ids as string[];
}

export function parseAltText(value: unknown): string | null {
  return isObject(value) && typeof value.altText === "string" ? value.altText : null;
}

const param = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/** Consulta del catálogo público. Los valores vacíos se ignoran; los mal formados no coinciden con nada. */
export function parseCatalogQuery(value: Record<string, unknown>): CatalogQuery {
  const page = Number(param(value.page) ?? "1");
  return {
    q: param(value.q),
    categoryId: param(value.categoryId),
    craftId: param(value.craftId),
    materialId: param(value.materialId),
    techniqueId: param(value.techniqueId),
    regionId: param(value.regionId),
    availability: param(value.availability) as Availability | undefined,
    artisanId: param(value.artisanId),
    page: Number.isFinite(page) ? page : 1,
  };
}
