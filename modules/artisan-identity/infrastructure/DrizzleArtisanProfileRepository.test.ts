import { afterAll, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { artisanProfiles } from "@ruwaqmaqui/db/schema/artisan-identity";
import { eq } from "drizzle-orm";
import { ProfileAlreadyExistsError } from "../application/ports";
import { emptyContent } from "../application/testing";
import { ArtisanProfile } from "../domain/profile";
import { DrizzleArtisanProfileRepository } from "./DrizzleArtisanProfileRepository";
import { createAccount, inRollback, openTestDb, testUrl } from "./test-db";

const complete = () =>
  emptyContent({
    bio: "Tejo en telar de cintura en Chinchero desde niña.",
    craftId: generateId(),
    techniqueIds: [generateId(), generateId()],
    materialIds: [generateId()],
    regionId: generateId(),
    locality: "Chinchero",
    community: "Umasbamba",
    workshopName: "Taller Away",
    story: "Primer párrafo.\n\nSegundo párrafo.",
  });

describe.skipIf(!testUrl)("DrizzleArtisanProfileRepository (PostgreSQL)", () => {
  const { db, close } = testUrl ? openTestDb() : { db: undefined!, close: async () => {} };
  afterAll(() => close());

  test("guarda y recupera el perfil completo, con listas, fechas y estado", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const account = await createAccount(tx, "roundtrip");
      const profile = ArtisanProfile.create({
        accountId: account,
        content: complete(),
        now: new Date(),
      });
      await repo.insert(profile);
      const loaded = await repo.findByAccount(account);
      return { profile: profile.toProps(), loaded: loaded?.toProps() };
    });
    expect(r.loaded).toEqual(r.profile);
  });

  test("una cuenta no puede tener dos perfiles (ProfileAlreadyExistsError)", async () => {
    const error = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const account = await createAccount(tx, "dup");
      await repo.insert(
        ArtisanProfile.create({ accountId: account, content: emptyContent(), now: new Date() }),
      );
      return tx
        .transaction((t) =>
          new DrizzleArtisanProfileRepository(t as never).insert(
            ArtisanProfile.create({ accountId: account, content: emptyContent(), now: new Date() }),
          ),
        )
        .then(
          () => null,
          (e: Error) => e,
        );
    });
    expect(error).toBeInstanceOf(ProfileAlreadyExistsError);
  });

  test("solo los publicados son públicos; el directorio va del más reciente al más antiguo", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const make = async (tag: string, state: "draft" | "pending" | "published", at: number) => {
        const account = await createAccount(tx, tag);
        let p = ArtisanProfile.create({
          accountId: account,
          content: complete(),
          now: new Date(at),
        });
        await repo.insert(p);
        if (state !== "draft") {
          p = p.requestPublication({ accountVerified: state === "published", now: new Date(at) });
          await repo.update(p);
        }
        return p;
      };
      const draft = await make("draft", "draft", 1_000);
      const pending = await make("pending", "pending", 2_000);
      const older = await make("older", "published", Date.UTC(2030, 0, 1));
      const newer = await make("newer", "published", Date.UTC(2030, 0, 2));
      const listed = (await repo.listPublished(100)).map((p) => p.id);
      return {
        draft: await repo.findPublishedById(draft.id),
        pending: await repo.findPublishedById(pending.id),
        published: (await repo.findPublishedById(newer.id))?.status,
        order: listed.filter((id) => id === older.id || id === newer.id),
        hidden: listed.includes(draft.id) || listed.includes(pending.id),
        expected: [newer.id, older.id],
      };
    });
    expect(r.draft).toBeNull();
    expect(r.pending).toBeNull();
    expect(r.published).toBe("published");
    expect(r.order).toEqual(r.expected);
    expect(r.hidden).toBe(false);
  });

  test("listPublished filtra por oficio y región en SQL", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const craftId = generateId();
      const regionId = generateId();
      const publish = async (tag: string, content: ReturnType<typeof complete>) => {
        const account = await createAccount(tx, tag);
        const p = ArtisanProfile.create({ accountId: account, content, now: new Date() });
        await repo.insert(p);
        const published = p.requestPublication({ accountVerified: true, now: new Date() });
        await repo.update(published);
        return published.id;
      };
      const both = await publish("both", { ...complete(), craftId, regionId });
      const craftOnly = await publish("craft", { ...complete(), craftId });
      const ids = async (filter: { craftId?: string; regionId?: string }) =>
        (await repo.listPublished(100, filter)).map((p) => p.id).sort();
      return {
        byCraft: await ids({ craftId }),
        byRegion: await ids({ regionId }),
        byBoth: await ids({ craftId, regionId }),
        expectedCraft: [both, craftOnly].sort(),
        both,
      };
    });
    expect(r.byCraft).toEqual(r.expectedCraft);
    expect(r.byRegion).toEqual([r.both]);
    expect(r.byBoth).toEqual([r.both]);
  });

  test("findPublishedByIds y listPublishedIds ignoran borradores", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const a = await createAccount(tx, "pub");
      const b = await createAccount(tx, "draft");
      const pub = ArtisanProfile.create({ accountId: a, content: complete(), now: new Date() });
      const draft = ArtisanProfile.create({ accountId: b, content: complete(), now: new Date() });
      await repo.insert(pub);
      await repo.insert(draft);
      await repo.update(pub.requestPublication({ accountVerified: true, now: new Date() }));
      return {
        found: (await repo.findPublishedByIds([pub.id, draft.id])).map((p) => p.id),
        ids: await repo.listPublishedIds(),
        pub: pub.id,
        draft: draft.id,
      };
    });
    expect(r.found).toEqual([r.pub]);
    expect(r.ids).toContain(r.pub);
    expect(r.ids).not.toContain(r.draft);
  });

  test("update nunca reasigna el perfil a otra cuenta ni toca uno ajeno", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleArtisanProfileRepository(tx);
      const owner = await createAccount(tx, "owner");
      const other = await createAccount(tx, "other");
      const profile = ArtisanProfile.create({
        accountId: owner,
        content: emptyContent(),
        now: new Date(),
      });
      await repo.insert(profile);
      // Un perfil con el mismo ID pero otra cuenta (p. ej. un error de programación) no actualiza nada.
      const forged = ArtisanProfile.restore({
        ...profile.toProps(),
        accountId: other,
        displayName: "Intruso",
      });
      await repo.update(forged);
      const [row] = await tx
        .select()
        .from(artisanProfiles)
        .where(eq(artisanProfiles.id, profile.id));
      return { account: row?.accountId, name: row?.displayName, owner };
    });
    expect(r.account).toBe(r.owner);
    expect(r.name).toBe("Taller Qori");
  });
});
