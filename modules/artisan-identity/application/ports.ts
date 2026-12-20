// Puertos de artisan-identity. Los implementan infrastructure/ (PostgreSQL) y apps/api, que inyecta la
// taxonomía (queries de craft-taxonomy) y la cuenta de la sesión: el módulo no importa otros módulos.
import type { ArtisanProfile } from "../domain/profile";

export interface ArtisanProfileRepository {
  findByAccount(accountId: string): Promise<ArtisanProfile | null>;
  /** Solo perfiles publicados: es la única lectura pública. */
  findPublishedById(profileId: string): Promise<ArtisanProfile | null>;
  /** Publicados, los más recientes primero, opcionalmente de un oficio y una región. */
  listPublished(limit: number, filter?: DirectoryFilter): Promise<ArtisanProfile[]>;
  /** Publicados con esos IDs (los demás se omiten). */
  findPublishedByIds(profileIds: string[]): Promise<ArtisanProfile[]>;
  /** IDs de todos los perfiles publicados. */
  listPublishedIds(): Promise<string[]>;
  /** Lanza ProfileAlreadyExistsError si la cuenta ya tiene perfil. */
  insert(profile: ArtisanProfile): Promise<void>;
  update(profile: ArtisanProfile): Promise<void>;
}

/** Filtros del directorio público (IDs de craft-taxonomy). */
export interface DirectoryFilter {
  craftId?: string;
  regionId?: string;
}

/** Término de la taxonomía tal como lo expone craft-taxonomy (nombre en su idioma original). */
export interface TaxonomyTerm {
  id: string;
  slug: string;
  name: string;
  locale: string;
}

export interface TaxonomyTechnique extends TaxonomyTerm {
  craftId: string;
}

export interface TaxonomyRegion extends TaxonomyTerm {
  countryCode: string;
}

/** Lectura de craft-taxonomy (consulta síncrona de solo lectura del contrato artisan-identity). */
export interface TaxonomyReader {
  listCrafts(): Promise<TaxonomyTerm[]>;
  listTechniquesByCraft(craftId: string): Promise<TaxonomyTechnique[]>;
  listMaterials(): Promise<TaxonomyTerm[]>;
  listRegions(): Promise<TaxonomyRegion[]>;
}

/** Cuenta autenticada que actúa: la resuelve apps/api a partir de la sesión de Better Auth. */
export interface Account {
  id: string;
  emailVerified: boolean;
}

export interface Clock {
  now(): Date;
}

export class ProfileAlreadyExistsError extends Error {
  override name = "ProfileAlreadyExistsError";
  constructor() {
    super("Esta cuenta ya tiene un perfil de artesano.");
  }
}

export class ProfileNotFoundError extends Error {
  override name = "ProfileNotFoundError";
  constructor() {
    super("Esta cuenta todavía no tiene un perfil de artesano.");
  }
}
