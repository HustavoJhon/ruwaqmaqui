import { describe, expect, test } from "bun:test";
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import {
  CraftTerm,
  InvalidTermError,
  MAX_NAME_LENGTH,
  MaterialTerm,
  RegionTerm,
  TechniqueTerm,
} from "./terms";

const craft = {
  slug: "ceramica",
  name: "Cerámica",
  description: "Piezas de arcilla.",
  locale: "es",
};
const ID = "0190f3a4-5b6c-7d8e-9f01-23456789abcd";

describe("CraftTerm", () => {
  test("create genera un UUIDv7 y conserva los datos (recortando espacios)", () => {
    const term = CraftTerm.create({ ...craft, name: "  Cerámica  " });
    expect(term.id).toMatch(UUID_V7_PATTERN);
    expect(term.toProps()).toEqual({ ...craft, id: term.id });
  });

  test("el ID es estable: restore(toProps()) devuelve el mismo término", () => {
    const term = CraftTerm.create(craft);
    expect(CraftTerm.restore(term.toProps()).toProps()).toEqual(term.toProps());
  });

  test("el ID no se puede cambiar: la instancia está congelada", () => {
    const term = CraftTerm.restore({ ...craft, id: ID });
    expect(() => {
      (term as { id: string }).id = "otro";
    }).toThrow(TypeError);
    expect(term.id).toBe(ID);
  });

  const invalid: [string, Partial<typeof craft & { id: string }>][] = [
    ["sin nombre", { name: "   " }],
    ["nombre demasiado largo", { name: "x".repeat(MAX_NAME_LENGTH + 1) }],
    ["slug con mayúsculas", { slug: "Ceramica" }],
    ["slug con espacios", { slug: "tejido en telar" }],
    ["slug con guion final", { slug: "ceramica-" }],
    ["idioma vacío", { locale: "" }],
    ["idioma no BCP 47", { locale: "español" }],
    ["id que no es UUIDv7", { id: "123" }],
    ["id UUIDv4", { id: "0190f3a4-5b6c-4d8e-9f01-23456789abcd" }],
  ];
  for (const [label, override] of invalid) {
    test(`rechaza un oficio ${label}`, () => {
      expect(() => CraftTerm.restore({ ...craft, id: ID, ...override })).toThrow(InvalidTermError);
    });
  }

  test("acepta idioma con región (es-PE) y quechua (qu)", () => {
    expect(CraftTerm.restore({ ...craft, id: ID, locale: "es-PE" }).locale).toBe("es-PE");
    expect(CraftTerm.restore({ ...craft, id: ID, locale: "qu" }).locale).toBe("qu");
  });
});

describe("TechniqueTerm", () => {
  const technique = { ...craft, slug: "torno", name: "Torno", craftId: ID };

  test("siempre pertenece a un oficio: sin craftId no se crea", () => {
    expect(() => TechniqueTerm.create({ ...technique, craftId: "" })).toThrow(
      "Una técnica siempre pertenece a un oficio",
    );
  });

  test("rechaza un craftId que no es UUIDv7", () => {
    expect(() => TechniqueTerm.create({ ...technique, craftId: "ceramica" })).toThrow(
      InvalidTermError,
    );
  });

  test("conserva craftId e ID entre toProps y restore, y no se pueden cambiar", () => {
    const term = TechniqueTerm.create(technique);
    expect(() => {
      (term as { craftId: string }).craftId = "otro";
    }).toThrow(TypeError);
    expect(term.craftId).toBe(ID);
    expect(TechniqueTerm.restore(term.toProps()).toProps()).toEqual(term.toProps());
  });

  test("valida nombre, slug e idioma igual que un oficio", () => {
    expect(() => TechniqueTerm.create({ ...technique, name: "" })).toThrow("Una técnica");
    expect(() => TechniqueTerm.create({ ...technique, slug: "Torno" })).toThrow(InvalidTermError);
    expect(() => TechniqueTerm.create({ ...technique, locale: "x" })).toThrow(InvalidTermError);
  });
});

describe("MaterialTerm y RegionTerm", () => {
  test("un material se valida como un oficio", () => {
    const m = MaterialTerm.create({
      slug: "plata",
      name: " Plata ",
      description: "",
      locale: "es",
    });
    expect(m.name).toBe("Plata");
    expect(() =>
      MaterialTerm.create({ slug: "plata", name: " ", description: "", locale: "es" }),
    ).toThrow("Un material no puede registrarse sin nombre.");
    expect(Object.isFrozen(m)).toBe(true);
  });

  test("una región exige un país ISO 3166-1 alfa-2", () => {
    const r = RegionTerm.create({ countryCode: "PE", slug: "cusco", name: "Cusco", locale: "es" });
    expect(r.toProps()).toEqual({
      id: r.id,
      countryCode: "PE",
      slug: "cusco",
      name: "Cusco",
      locale: "es",
    });
    for (const countryCode of ["pe", "PER", "", "P1"])
      expect(() =>
        RegionTerm.create({ countryCode, slug: "cusco", name: "Cusco", locale: "es" }),
      ).toThrow("ISO 3166-1");
    expect(() =>
      RegionTerm.restore({
        id: "x",
        countryCode: "PE",
        slug: "cusco",
        name: "Cusco",
        locale: "es",
      }),
    ).toThrow("UUIDv7");
  });
});
