import { beforeEach, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { InvalidProfileError, ProfileStateError } from "../domain/profile";
import { ProfileAlreadyExistsError, ProfileNotFoundError } from "./ports";
import { makeProfiles } from "./profiles";
import { emptyContent, fakeTaxonomy, InMemoryProfileRepository } from "./testing";

const rosa = { id: "acc-rosa", emailVerified: false };
const rosaVerified = { ...rosa, emailVerified: true };
const juan = { id: "acc-juan", emailVerified: true };

let repository: InMemoryProfileRepository;
let tax: ReturnType<typeof fakeTaxonomy>;
let profiles: ReturnType<typeof makeProfiles>;
let tick = 0;

beforeEach(() => {
  repository = new InMemoryProfileRepository();
  tax = fakeTaxonomy();
  tick = 0;
  profiles = makeProfiles({
    repository,
    taxonomy: tax.reader,
    clock: { now: () => new Date(Date.UTC(2026, 11, 20, 10, tick++)) },
  });
});

const complete = () =>
  emptyContent({
    bio: "Modelo cerámica en Pucará con técnicas de mi abuela.",
    craftId: tax.terms.ceramica.id,
    techniqueIds: [tax.terms.torno.id],
    materialIds: [tax.terms.arcilla.id],
    regionId: tax.terms.puno.id,
    locality: "Pucará",
  });

const errorOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error("se esperaba un error");
};

describe("crear y consultar el perfil propio", () => {
  test("sin perfil, getOwnProfile devuelve null", async () => {
    expect(await profiles.getOwnProfile(rosa)).toBeNull();
  });

  test("crea un borrador sin exigir email verificado y resuelve los nombres de la taxonomía", async () => {
    const view = await profiles.createProfile(rosa, complete());
    expect(view.status).toBe("draft");
    expect(view.accountVerified).toBe(false);
    expect(view.missingForPublication).toEqual([]);
    expect(view.display.craft?.name).toBe("Cerámica");
    expect(view.display.techniques.map((t) => t.name)).toEqual(["Torno"]);
    expect(view.display.materials.map((t) => t.name)).toEqual(["Arcilla"]);
    expect(view.display.region).toMatchObject({ name: "Puno", countryCode: "PE" });
    expect((await profiles.getOwnProfile(rosa))?.id).toBe(view.id);
  });

  test("un borrador mínimo (solo el nombre) también se guarda, con lo que falta para publicar", async () => {
    const view = await profiles.createProfile(rosa, emptyContent());
    expect(view.missingForPublication).toEqual(["bio", "craftId", "regionId"]);
  });

  test("una cuenta no puede tener dos perfiles", async () => {
    await profiles.createProfile(rosa, emptyContent());
    expect(await errorOf(profiles.createProfile(rosa, emptyContent()))).toBeInstanceOf(
      ProfileAlreadyExistsError,
    );
  });
});

describe("validación contra la taxonomía", () => {
  test("términos inexistentes y técnicas de otro oficio o sin oficio", async () => {
    const error = await errorOf(
      profiles.createProfile(
        rosa,
        emptyContent({
          craftId: generateId(),
          techniqueIds: [tax.terms.telar.id],
          materialIds: [generateId()],
          regionId: generateId(),
        }),
      ),
    );
    expect((error as InvalidProfileError).issues).toEqual([
      { field: "craftId", code: "unknown_term" },
      { field: "techniqueIds", code: "not_in_craft" },
      { field: "materialIds", code: "unknown_term" },
      { field: "regionId", code: "unknown_term" },
    ]);
    const otherCraft = await errorOf(
      profiles.createProfile(
        rosa,
        emptyContent({ craftId: tax.terms.ceramica.id, techniqueIds: [tax.terms.telar.id] }),
      ),
    );
    expect((otherCraft as InvalidProfileError).issues).toEqual([
      { field: "techniqueIds", code: "not_in_craft" },
    ]);
    expect(repository.rows.size).toBe(0);
  });
});

describe("permisos: cada cuenta solo administra su propio perfil", () => {
  test("otra cuenta no puede editar, publicar ni despublicar un perfil ajeno", async () => {
    const own = await profiles.createProfile(rosa, complete());
    for (const action of [
      profiles.updateProfile(juan, emptyContent({ displayName: "Intruso" })),
      profiles.requestPublication(juan),
      profiles.unpublish(juan),
    ])
      expect(await errorOf(action)).toBeInstanceOf(ProfileNotFoundError);
    const after = await profiles.getOwnProfile(rosa);
    expect(after?.content.displayName).toBe("Taller Qori");
    expect(after?.status).toBe("draft");
    expect(after?.id).toBe(own.id);
    expect(await profiles.getOwnProfile(juan)).toBeNull();
  });
});

describe("estados y visibilidad pública", () => {
  test("sin email verificado: pendiente de verificación y no público", async () => {
    const { id } = await profiles.createProfile(rosa, complete());
    const pending = await profiles.requestPublication(rosa);
    expect(pending.status).toBe("pending_verification");
    expect(pending.submittedAt).not.toBeNull();
    expect(pending.publishedAt).toBeNull();
    expect(await profiles.getPublicProfile(id)).toBeNull();
    expect(await profiles.listPublicProfiles()).toEqual([]);
  });

  test("con email verificado: publicado, visible y en el directorio", async () => {
    const { id } = await profiles.createProfile(rosa, complete());
    await profiles.requestPublication(rosa);
    const published = await profiles.requestPublication(rosaVerified);
    expect(published.status).toBe("published");
    const pub = await profiles.getPublicProfile(id);
    expect(pub).toMatchObject({ id, displayName: "Taller Qori", locality: "Pucará" });
    expect(pub?.craft?.name).toBe("Cerámica");
    expect(Object.keys(pub ?? {})).not.toContain("accountId");
    const cards = await profiles.listPublicProfiles();
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ id, craft: { name: "Cerámica" }, region: { name: "Puno" } });
  });

  test("publicar un borrador incompleto falla con lo que falta", async () => {
    await profiles.createProfile(rosaVerified, emptyContent());
    const error = await errorOf(profiles.requestPublication(rosaVerified));
    expect(error).toBeInstanceOf(ProfileStateError);
    expect((error as ProfileStateError).missing).toEqual(["bio", "craftId", "regionId"]);
  });

  test("editar un perfil publicado lo mantiene publicado; dejarlo incompleto no se permite", async () => {
    await profiles.createProfile(rosaVerified, complete());
    await profiles.requestPublication(rosaVerified);
    const edited = await profiles.updateProfile(rosaVerified, {
      ...complete(),
      story: "Nueva historia.",
    });
    expect(edited.status).toBe("published");
    expect(edited.content.story).toBe("Nueva historia.");
    expect(
      await errorOf(profiles.updateProfile(rosaVerified, { ...complete(), regionId: null })),
    ).toBeInstanceOf(ProfileStateError);
  });

  test("despublicar lo retira de la vista pública", async () => {
    const { id } = await profiles.createProfile(rosaVerified, complete());
    await profiles.requestPublication(rosaVerified);
    expect((await profiles.unpublish(rosaVerified)).status).toBe("draft");
    expect(await profiles.getPublicProfile(id)).toBeNull();
    expect(await errorOf(profiles.unpublish(rosaVerified))).toBeInstanceOf(ProfileStateError);
  });

  test("el directorio se filtra por oficio y por región", async () => {
    const ana = { id: "acc-ana", emailVerified: true };
    await profiles.createProfile(rosaVerified, complete());
    await profiles.requestPublication(rosaVerified);
    await profiles.createProfile(ana, {
      ...complete(),
      displayName: "Ana",
      craftId: tax.terms.textileria.id,
      techniqueIds: [tax.terms.telar.id],
      regionId: tax.terms.cusco.id,
    });
    await profiles.requestPublication(ana);
    const names = async (filter: Parameters<typeof profiles.listPublicProfiles>[0]) =>
      (await profiles.listPublicProfiles(filter)).map((p) => p.displayName).sort();
    expect(await names({})).toEqual(["Ana", "Taller Qori"]);
    expect(await names({ craftId: tax.terms.ceramica.id })).toEqual(["Taller Qori"]);
    expect(await names({ regionId: tax.terms.cusco.id })).toEqual(["Ana"]);
    expect(await names({ craftId: tax.terms.ceramica.id, regionId: tax.terms.cusco.id })).toEqual(
      [],
    );
    expect(await names({ craftId: "no-es-un-id" })).toEqual([]);
  });

  test("fichas públicas por ID e IDs publicados: solo perfiles publicados", async () => {
    const draft = await profiles.createProfile(juan, complete());
    const pub = await profiles.createProfile(rosaVerified, complete());
    await profiles.requestPublication(rosaVerified);
    const cards = await profiles.getPublicCards([pub.id, draft.id, "x", pub.id]);
    expect(cards.map((c) => c.id)).toEqual([pub.id]);
    expect(cards[0]?.craft?.name).toBe("Cerámica");
    expect(await profiles.getPublicCards([])).toEqual([]);
    expect(await profiles.listPublishedProfileIds()).toEqual([pub.id]);
  });

  test("un ID público mal formado es 'no encontrado'", async () => {
    expect(await profiles.getPublicProfile("no-es-un-id")).toBeNull();
  });

  test("un término retirado de la taxonomía deja de mostrarse, sin romper el perfil", async () => {
    await profiles.createProfile(rosa, complete());
    tax.reader.listMaterials = async () => [tax.terms.alpaca];
    const view = await profiles.getOwnProfile(rosa);
    expect(view?.display.materials).toEqual([]);
    expect(view?.content.materialIds).toEqual([tax.terms.arcilla.id]);
  });
});
