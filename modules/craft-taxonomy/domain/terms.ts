// Dominio de craft-taxonomy (EPIC-04): oficios y técnicas del vocabulario curado.
//
// Invariantes (docs/architecture/04-contratos/craft-taxonomy.md):
// - El ID es un UUIDv7 estable de por vida: ningún método lo cambia y las referencias van por ID.
// - Una técnica siempre pertenece a un oficio.
// - Todo texto público lleva su idioma original en BCP 47 (ADR-0004).
// Los términos son inmutables: se construyen validados, se congelan y no exponen mutadores.
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";

export const MAX_NAME_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 2000;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Subconjunto de BCP 47 suficiente para la taxonomía: idioma (es, en, qu) y región opcional (es-PE).
const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

export class InvalidTermError extends Error {
  override name = "InvalidTermError";
}

export interface CraftTermProps {
  id: string;
  slug: string;
  name: string;
  description: string;
  locale: string;
}

export interface TechniqueTermProps extends CraftTermProps {
  craftId: string;
}

function requireId(value: string, field: string): string {
  if (!UUID_V7_PATTERN.test(value)) throw new InvalidTermError(`${field} debe ser un UUIDv7.`);
  return value;
}

function validateCommon(props: CraftTermProps, subject: string): CraftTermProps {
  const name = props.name.trim();
  const description = props.description.trim();
  if (!name) throw new InvalidTermError(`${subject} no puede registrarse sin nombre.`);
  if (name.length > MAX_NAME_LENGTH)
    throw new InvalidTermError(`El nombre admite como máximo ${MAX_NAME_LENGTH} caracteres.`);
  if (description.length > MAX_DESCRIPTION_LENGTH)
    throw new InvalidTermError(
      `La descripción admite como máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    );
  if (!SLUG_PATTERN.test(props.slug))
    throw new InvalidTermError("El slug solo admite minúsculas, dígitos y guiones (kebab-case).");
  if (!LOCALE_PATTERN.test(props.locale))
    throw new InvalidTermError("El idioma debe ser un código BCP 47 (por ejemplo es o es-PE).");
  return {
    id: requireId(props.id, "El id"),
    slug: props.slug,
    name,
    description,
    locale: props.locale,
  };
}

export class CraftTerm {
  private constructor(
    readonly id: string,
    readonly slug: string,
    readonly name: string,
    readonly description: string,
    readonly locale: string,
  ) {
    Object.freeze(this);
  }

  /** Término nuevo, con un ID recién generado. */
  static create(input: Omit<CraftTermProps, "id">): CraftTerm {
    return CraftTerm.restore({ ...input, id: generateId() });
  }

  /** Término existente (persistencia o datos semilla con ID fijo). Valida igual que `create`. */
  static restore(props: CraftTermProps): CraftTerm {
    const p = validateCommon(props, "Un oficio");
    return new CraftTerm(p.id, p.slug, p.name, p.description, p.locale);
  }

  toProps(): CraftTermProps {
    const { id, slug, name, description, locale } = this;
    return { id, slug, name, description, locale };
  }
}

export class TechniqueTerm {
  private constructor(
    readonly id: string,
    readonly craftId: string,
    readonly slug: string,
    readonly name: string,
    readonly description: string,
    readonly locale: string,
  ) {
    Object.freeze(this);
  }

  static create(input: Omit<TechniqueTermProps, "id">): TechniqueTerm {
    return TechniqueTerm.restore({ ...input, id: generateId() });
  }

  static restore(props: TechniqueTermProps): TechniqueTerm {
    if (!props.craftId)
      throw new InvalidTermError("Una técnica siempre pertenece a un oficio: falta craftId.");
    const craftId = requireId(props.craftId, "El craftId");
    const p = validateCommon(props, "Una técnica");
    return new TechniqueTerm(p.id, craftId, p.slug, p.name, p.description, p.locale);
  }

  toProps(): TechniqueTermProps {
    const { id, craftId, slug, name, description, locale } = this;
    return { id, craftId, slug, name, description, locale };
  }
}

/** Material con el que se trabaja (fibra, arcilla, metal…). Misma forma y reglas que un oficio. */
export class MaterialTerm {
  private constructor(
    readonly id: string,
    readonly slug: string,
    readonly name: string,
    readonly description: string,
    readonly locale: string,
  ) {
    Object.freeze(this);
  }

  static create(input: Omit<CraftTermProps, "id">): MaterialTerm {
    return MaterialTerm.restore({ ...input, id: generateId() });
  }

  static restore(props: CraftTermProps): MaterialTerm {
    const p = validateCommon(props, "Un material");
    return new MaterialTerm(p.id, p.slug, p.name, p.description, p.locale);
  }

  toProps(): CraftTermProps {
    const { id, slug, name, description, locale } = this;
    return { id, slug, name, description, locale };
  }
}

/** Categoría de producto por uso o tipo (prendas, vajilla…). Misma forma y reglas que un oficio. */
export class CategoryTerm {
  private constructor(
    readonly id: string,
    readonly slug: string,
    readonly name: string,
    readonly description: string,
    readonly locale: string,
  ) {
    Object.freeze(this);
  }

  static create(input: Omit<CraftTermProps, "id">): CategoryTerm {
    return CategoryTerm.restore({ ...input, id: generateId() });
  }

  static restore(props: CraftTermProps): CategoryTerm {
    const p = validateCommon(props, "Una categoría");
    return new CategoryTerm(p.id, p.slug, p.name, p.description, p.locale);
  }

  toProps(): CraftTermProps {
    const { id, slug, name, description, locale } = this;
    return { id, slug, name, description, locale };
  }
}

export interface RegionTermProps {
  id: string;
  /** País en ISO 3166-1 alfa-2 (ADR-0004). */
  countryCode: string;
  slug: string;
  name: string;
  locale: string;
}

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

/** Región de origen (en Perú, el departamento). Su slug es único dentro de su país. */
export class RegionTerm {
  private constructor(
    readonly id: string,
    readonly countryCode: string,
    readonly slug: string,
    readonly name: string,
    readonly locale: string,
  ) {
    Object.freeze(this);
  }

  static create(input: Omit<RegionTermProps, "id">): RegionTerm {
    return RegionTerm.restore({ ...input, id: generateId() });
  }

  static restore(props: RegionTermProps): RegionTerm {
    if (!COUNTRY_CODE_PATTERN.test(props.countryCode))
      throw new InvalidTermError("El país debe ser un código ISO 3166-1 alfa-2 (por ejemplo PE).");
    const p = validateCommon({ ...props, description: "" }, "Una región");
    return new RegionTerm(p.id, props.countryCode, p.slug, p.name, p.locale);
  }

  toProps(): RegionTermProps {
    const { id, countryCode, slug, name, locale } = this;
    return { id, countryCode, slug, name, locale };
  }
}
