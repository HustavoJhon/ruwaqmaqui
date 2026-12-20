// Repositorio PostgreSQL de perfiles de artesano. Sin JOIN contra tablas de otros módulos.
import { artisanProfiles } from "@ruwaqmaqui/db/schema/artisan-identity";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import {
  type ArtisanProfileRepository,
  type DirectoryFilter,
  ProfileAlreadyExistsError,
} from "../application/ports";
import { ArtisanProfile } from "../domain/profile";
import type { Database } from "./database";

type Row = typeof artisanProfiles.$inferSelect;

const toProfile = (row: Row) =>
  ArtisanProfile.restore({
    id: row.id,
    accountId: row.accountId,
    status: row.status,
    displayName: row.displayName,
    workshopName: row.workshopName,
    bio: row.bio,
    story: row.story,
    locale: row.locale,
    craftId: row.craftId,
    techniqueIds: row.techniqueIds,
    materialIds: row.materialIds,
    regionId: row.regionId,
    locality: row.locality,
    community: row.community,
    submittedAt: row.submittedAt,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });

const UNIQUE_VIOLATION = "23505";
const errorCode = (error: unknown) =>
  (error as { cause?: { code?: string }; code?: string }).cause?.code ??
  (error as { code?: string }).code;

export class DrizzleArtisanProfileRepository implements ArtisanProfileRepository {
  constructor(private readonly db: Database) {}

  async findByAccount(accountId: string): Promise<ArtisanProfile | null> {
    const [row] = await this.db
      .select()
      .from(artisanProfiles)
      .where(and(eq(artisanProfiles.accountId, accountId), isNull(artisanProfiles.deletedAt)));
    return row ? toProfile(row) : null;
  }

  async findPublishedById(profileId: string): Promise<ArtisanProfile | null> {
    const [row] = await this.db
      .select()
      .from(artisanProfiles)
      .where(
        and(
          eq(artisanProfiles.id, profileId),
          eq(artisanProfiles.status, "published"),
          isNull(artisanProfiles.deletedAt),
        ),
      );
    return row ? toProfile(row) : null;
  }

  async listPublished(limit: number, filter: DirectoryFilter = {}): Promise<ArtisanProfile[]> {
    const rows = await this.db
      .select()
      .from(artisanProfiles)
      .where(
        and(
          eq(artisanProfiles.status, "published"),
          isNull(artisanProfiles.deletedAt),
          filter.craftId ? eq(artisanProfiles.craftId, filter.craftId) : undefined,
          filter.regionId ? eq(artisanProfiles.regionId, filter.regionId) : undefined,
        ),
      )
      .orderBy(desc(artisanProfiles.publishedAt), desc(artisanProfiles.id))
      .limit(limit);
    return rows.map(toProfile);
  }

  async findPublishedByIds(profileIds: string[]): Promise<ArtisanProfile[]> {
    if (profileIds.length === 0) return [];
    const rows = await this.db
      .select()
      .from(artisanProfiles)
      .where(
        and(
          inArray(artisanProfiles.id, profileIds),
          eq(artisanProfiles.status, "published"),
          isNull(artisanProfiles.deletedAt),
        ),
      );
    return rows.map(toProfile);
  }

  async listPublishedIds(): Promise<string[]> {
    const rows = await this.db
      .select({ id: artisanProfiles.id })
      .from(artisanProfiles)
      .where(and(eq(artisanProfiles.status, "published"), isNull(artisanProfiles.deletedAt)));
    return rows.map((r) => r.id);
  }

  async insert(profile: ArtisanProfile): Promise<void> {
    try {
      await this.db.insert(artisanProfiles).values(profile.toProps());
    } catch (error) {
      if (errorCode(error) === UNIQUE_VIOLATION) throw new ProfileAlreadyExistsError();
      throw error;
    }
  }

  async update(profile: ArtisanProfile): Promise<void> {
    const { id, accountId: _accountId, createdAt: _createdAt, ...changes } = profile.toProps();
    // La cuenta dueña forma parte del filtro: nunca se reasigna un perfil a otra cuenta.
    await this.db
      .update(artisanProfiles)
      .set(changes)
      .where(and(eq(artisanProfiles.id, id), eq(artisanProfiles.accountId, profile.accountId)));
  }
}
