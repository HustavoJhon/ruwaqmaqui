// Lectura del cuerpo JSON de crear/editar perfil: solo forma y tipos. Las reglas (longitudes, IDs, taxonomía)
// las aplican el dominio y la aplicación, que devuelven errores por campo.
import type { ProfileContent } from "../domain/profile";

const MAX_IDS = 100;

class ShapeError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Devuelve el contenido, o `null` si el cuerpo no tiene la forma esperada. */
export function parseProfileInput(value: unknown): ProfileContent | null {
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

  try {
    if (typeof value.displayName !== "string") throw new ShapeError("displayName");
    return {
      displayName: value.displayName,
      workshopName: nullableText("workshopName"),
      bio: text("bio"),
      story: text("story"),
      locale: text("locale", "es"),
      craftId: nullableText("craftId"),
      techniqueIds: idList("techniqueIds"),
      materialIds: idList("materialIds"),
      regionId: nullableText("regionId"),
      locality: text("locality"),
      community: text("community"),
    };
  } catch (error) {
    if (error instanceof ShapeError) return null;
    throw error;
  }
}
