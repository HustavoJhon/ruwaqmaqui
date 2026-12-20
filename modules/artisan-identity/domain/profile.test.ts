import { describe, expect, test } from "bun:test";
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import {
  ArtisanProfile,
  InvalidProfileError,
  missingForPublication,
  normalizeContent,
  PROFILE_LIMITS,
  type ProfileContent,
  ProfileStateError,
} from "./profile";

const now = new Date("2026-12-20T10:00:00Z");
const later = new Date("2026-12-20T11:00:00Z");

const empty: ProfileContent = {
  displayName: "Taller Qori",
  workshopName: null,
  bio: "",
  story: "",
  locale: "es",
  craftId: null,
  techniqueIds: [],
  materialIds: [],
  regionId: null,
  locality: "",
  community: "",
};

const complete = (): ProfileContent => ({
  ...empty,
  bio: "Tejo con mi familia desde hace treinta años.",
  craftId: generateId(),
  regionId: generateId(),
});

const issuesOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(InvalidProfileError);
    return (error as InvalidProfileError).issues;
  }
  throw new Error("se esperaba InvalidProfileError");
};

describe("normalizeContent", () => {
  test("recorta y normaliza espacios; conserva los párrafos de la biografía y la historia", () => {
    const c = normalizeContent({
      ...empty,
      displayName: "  Rosa   Quispe ",
      workshopName: "   ",
      bio: "Primera línea.  \r\n\r\n\r\n\r\nSegunda.  ",
      locality: " Chinchero ",
      community: "  Comunidad   de Umasbamba ",
    });
    expect(c.displayName).toBe("Rosa Quispe");
    expect(c.workshopName).toBeNull();
    expect(c.bio).toBe("Primera línea.\n\nSegunda.");
    expect(c.locality).toBe("Chinchero");
    expect(c.community).toBe("Comunidad de Umasbamba");
  });

  test("las listas de IDs se deduplican conservando el orden", () => {
    const [a, b] = [generateId(), generateId()];
    expect(normalizeContent({ ...empty, techniqueIds: [a, b, a] }).techniqueIds).toEqual([a, b]);
  });

  test("informa de todos los problemas a la vez, con su límite", () => {
    const L = PROFILE_LIMITS;
    const issues = issuesOf(() =>
      normalizeContent({
        displayName: "R",
        workshopName: "x".repeat(L.workshopNameMax + 1),
        bio: "x".repeat(L.bioMax + 1),
        story: "x".repeat(L.storyMax + 1),
        locale: "español",
        craftId: "no-es-un-id",
        techniqueIds: Array.from({ length: L.techniquesMax + 1 }, generateId),
        materialIds: ["x"],
        regionId: "123",
        locality: "x".repeat(L.localityMax + 1),
        community: "x".repeat(L.communityMax + 1),
      }),
    );
    expect(issues).toEqual([
      { field: "displayName", code: "too_short", limit: L.displayNameMin },
      { field: "workshopName", code: "too_long", limit: L.workshopNameMax },
      { field: "bio", code: "too_long", limit: L.bioMax },
      { field: "story", code: "too_long", limit: L.storyMax },
      { field: "locale", code: "invalid" },
      { field: "craftId", code: "invalid" },
      { field: "techniqueIds", code: "too_many", limit: L.techniquesMax },
      { field: "materialIds", code: "invalid" },
      { field: "regionId", code: "invalid" },
      { field: "locality", code: "too_long", limit: L.localityMax },
      { field: "community", code: "too_long", limit: L.communityMax },
    ]);
  });

  test("el nombre público es obligatorio; los caracteres se cuentan como el usuario los ve", () => {
    expect(issuesOf(() => normalizeContent({ ...empty, displayName: "   " }))).toEqual([
      { field: "displayName", code: "required" },
    ]);
    // 80 caracteres con tildes y ñ: válidos aunque ocupen más bytes.
    expect(normalizeContent({ ...empty, displayName: "ñ".repeat(80) }).displayName).toHaveLength(
      80,
    );
  });
});

describe("missingForPublication", () => {
  test("pide nombre, biografía suficiente, oficio y región", () => {
    expect(missingForPublication(empty)).toEqual(["bio", "craftId", "regionId"]);
    expect(missingForPublication({ ...complete(), bio: "Muy corta." })).toEqual(["bio"]);
    expect(missingForPublication(complete())).toEqual([]);
  });
});

describe("ArtisanProfile", () => {
  test("se crea como borrador, con ID UUIDv7 y la cuenta dueña", () => {
    const p = ArtisanProfile.create({ accountId: "acc-1", content: empty, now });
    expect(p.status).toBe("draft");
    expect(p.id).toMatch(UUID_V7_PATTERN);
    expect(p.accountId).toBe("acc-1");
    expect(p.toProps()).toMatchObject({ createdAt: now, updatedAt: now, publishedAt: null });
    expect(() => ArtisanProfile.create({ accountId: "", content: empty, now })).toThrow();
  });

  test("un borrador incompleto se puede editar", () => {
    const p = ArtisanProfile.create({ accountId: "acc-1", content: empty, now });
    const edited = p.withContent({ ...empty, story: "Mi historia." }, later);
    expect(edited.content.story).toBe("Mi historia.");
    expect(edited.toProps().updatedAt).toEqual(later);
    expect(p.content.story).toBe(""); // inmutable: el original no cambia
  });

  test("solicitar publicación de un borrador incompleto falla con lo que falta", () => {
    const p = ArtisanProfile.create({ accountId: "acc-1", content: empty, now });
    try {
      p.requestPublication({ accountVerified: true, now });
      throw new Error("se esperaba ProfileStateError");
    } catch (error) {
      expect(error).toBeInstanceOf(ProfileStateError);
      expect((error as ProfileStateError).code).toBe("incomplete");
      expect((error as ProfileStateError).missing).toEqual(["bio", "craftId", "regionId"]);
    }
  });

  test("sin cuenta verificada, un perfil completo queda pendiente de verificación (no publicado)", () => {
    const p = ArtisanProfile.create({ accountId: "acc-1", content: complete(), now });
    const pending = p.requestPublication({ accountVerified: false, now: later });
    expect(pending.status).toBe("pending_verification");
    expect(pending.toProps()).toMatchObject({ submittedAt: later, publishedAt: null });
  });

  test("con cuenta verificada se publica; desde pendiente también, conservando la fecha de solicitud", () => {
    const p = ArtisanProfile.create({ accountId: "acc-1", content: complete(), now });
    const published = p.requestPublication({ accountVerified: true, now: later });
    expect(published.status).toBe("published");
    expect(published.toProps()).toMatchObject({ submittedAt: later, publishedAt: later });

    const pending = p.requestPublication({ accountVerified: false, now });
    const fromPending = pending.requestPublication({ accountVerified: true, now: later });
    expect(fromPending.toProps()).toMatchObject({
      status: "published",
      submittedAt: now,
      publishedAt: later,
    });
    // Idempotente sobre un perfil publicado.
    expect(published.requestPublication({ accountVerified: true, now })).toBe(published);
  });

  test("un perfil pendiente o publicado no puede quedar incompleto", () => {
    const published = ArtisanProfile.create({
      accountId: "a",
      content: complete(),
      now,
    }).requestPublication({ accountVerified: true, now });
    expect(() => published.withContent({ ...published.content, craftId: null }, later)).toThrow(
      ProfileStateError,
    );
    const edited = published.withContent({ ...published.content, story: "Nueva." }, later);
    expect(edited.status).toBe("published");
  });

  test("despublicar vuelve a borrador; un borrador no se puede despublicar", () => {
    const p = ArtisanProfile.create({ accountId: "a", content: complete(), now });
    const draft = p.requestPublication({ accountVerified: true, now }).unpublish(later);
    expect(draft.toProps()).toMatchObject({
      status: "draft",
      publishedAt: null,
      submittedAt: null,
    });
    expect(() => draft.unpublish(later)).toThrow(ProfileStateError);
  });

  test("restore valida el ID, el estado y el contenido", () => {
    const props = ArtisanProfile.create({ accountId: "a", content: complete(), now }).toProps();
    expect(ArtisanProfile.restore(props).toProps()).toEqual(props);
    expect(() => ArtisanProfile.restore({ ...props, id: "x" })).toThrow("UUIDv7");
    expect(() => ArtisanProfile.restore({ ...props, status: "archived" as never })).toThrow(
      "Estado",
    );
    expect(() => ArtisanProfile.restore({ ...props, locale: "!" })).toThrow(InvalidProfileError);
  });

  test("las listas que devuelve son copias: modificarlas no altera el perfil", () => {
    const p = ArtisanProfile.create({
      accountId: "a",
      content: { ...empty, materialIds: [generateId()] },
      now,
    });
    p.content.materialIds.push(generateId());
    expect(p.content.materialIds).toHaveLength(1);
    expect(Object.isFrozen(p)).toBe(true);
  });
});
