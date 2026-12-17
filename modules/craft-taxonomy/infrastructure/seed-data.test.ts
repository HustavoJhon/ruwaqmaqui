import { describe, expect, test } from "bun:test";
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import { buildSeedTerms } from "./seed";
import { CRAFT_SEED, SEED_LOCALE } from "./seed-data";

describe("datos semilla de craft-taxonomy", () => {
  test("todos los términos cumplen los invariantes del dominio", () => {
    const { crafts, techniques } = buildSeedTerms();
    expect(crafts.length).toBe(CRAFT_SEED.length);
    expect(techniques.length).toBe(CRAFT_SEED.reduce((n, c) => n + c.techniques.length, 0));
  });

  test("incluye oficios y técnicas (AC1): al menos 8 oficios y cada uno con alguna técnica", () => {
    expect(CRAFT_SEED.length).toBeGreaterThanOrEqual(8);
    for (const craft of CRAFT_SEED) expect(craft.techniques.length).toBeGreaterThan(0);
  });

  test("los IDs son UUIDv7 fijos y no se repiten entre oficios y técnicas", () => {
    const ids = CRAFT_SEED.flatMap((c) => [c.id, ...c.techniques.map((t) => t.id)]);
    for (const id of ids) expect(id).toMatch(UUID_V7_PATTERN);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("los slugs de oficio son únicos, y los de técnica únicos dentro de su oficio", () => {
    const craftSlugs = CRAFT_SEED.map((c) => c.slug);
    expect(new Set(craftSlugs).size).toBe(craftSlugs.length);
    for (const craft of CRAFT_SEED) {
      const slugs = craft.techniques.map((t) => t.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  test("cada técnica referencia a su oficio por ID", () => {
    const { techniques } = buildSeedTerms();
    const craftIds = new Set(CRAFT_SEED.map((c) => c.id));
    for (const t of techniques) expect(craftIds.has(t.craftId)).toBe(true);
  });

  test("los textos guardan su idioma original (ADR-0004)", () => {
    expect(SEED_LOCALE).toBe("es");
    const { crafts, techniques } = buildSeedTerms();
    for (const t of [...crafts, ...techniques]) expect(t.locale).toBe("es");
  });
});
