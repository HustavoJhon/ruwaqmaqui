// T16: generateId() produce UUIDv7 válidos, únicos y ordenables por tiempo como string.
// Cada prueba con reloj simulado usa su propio generador (createIdGenerator) para no compartir estado.
import { describe, expect, test } from "bun:test";
import {
  createIdGenerator,
  generateId,
  idTimestamp,
  MAX_CLOCK_REGRESSION_MS,
  UUID_V7_PATTERN,
} from "./id";

/** Reloj controlable: `clock.at(iso)` fija el instante, `clock.now()` lo devuelve. */
function fakeClock(iso: string) {
  let ms = Date.parse(iso);
  return {
    now: () => ms,
    at: (value: string) => {
      ms = Date.parse(value);
    },
  };
}

describe("generateId", () => {
  test("produce un UUIDv7 en minúsculas (versión 7, variante RFC 9562)", () => {
    for (let i = 0; i < 1000; i++) {
      const id = generateId();
      expect(id).toMatch(UUID_V7_PATTERN);
      expect(id[14]).toBe("7");
      expect("89ab").toContain(id[19] ?? "");
    }
  });

  test("codifica el instante de creación", () => {
    const before = Date.now();
    const id = generateId();
    const after = Date.now();
    expect(idTimestamp(id)).toBeGreaterThanOrEqual(before);
    expect(idTimestamp(id)).toBeLessThanOrEqual(after);
  });

  test("100 000 IDs reales: todos únicos y ya en orden lexicográfico", () => {
    const ids = Array.from({ length: 100_000 }, () => generateId());
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
  });

  test("IDs generados con pausas reales ordenan igual que su creación", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      ids.push(generateId());
      await Bun.sleep(3);
    }
    expect([...ids].sort()).toEqual(ids);
    const times = ids.map(idTimestamp);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });
});

describe("createIdGenerator (reloj simulado)", () => {
  test("IDs de instantes distintos ordenan como strings igual que en el tiempo", () => {
    const instants = [
      "1970-01-01T00:00:00.001Z",
      "2026-12-13T00:00:00.000Z",
      "2026-12-13T00:00:00.001Z",
      "2026-12-13T00:00:01.000Z",
      "2027-01-01T00:00:00.000Z",
      "2100-06-15T08:30:00.000Z",
      "8000-01-01T00:00:00.000Z",
    ];
    const clock = fakeClock(instants[0] ?? "");
    const generate = createIdGenerator(clock.now);
    const ids = instants.map((iso) => {
      clock.at(iso);
      return generate();
    });
    expect(ids.map(idTimestamp)).toEqual(instants.map((iso) => Date.parse(iso)));
    expect([...ids].sort()).toEqual(ids);
    // Desordenados al azar, ordenar los strings devuelve el orden temporal.
    const shuffled = [...ids].sort(() => Math.random() - 0.5);
    expect(shuffled.sort()).toEqual(ids);
  });

  test("en el mismo milisegundo son únicos y estrictamente crecientes (contador monótono)", () => {
    const clock = fakeClock("2026-12-13T12:00:00.000Z");
    const generate = createIdGenerator(clock.now);
    const ids = Array.from({ length: 10_000 }, () => generate());
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < ids.length; i++) expect((ids[i - 1] ?? "") < (ids[i] ?? "")).toBe(true);
    // Al desbordarse el contador de 12 bits se avanza un milisegundo lógico: 10 000 IDs caben en pocos ms.
    const drift = idTimestamp(ids.at(-1) ?? "") - clock.now();
    expect(drift).toBeGreaterThan(0);
    expect(drift).toBeLessThan(10);
  });

  test("tras un desbordamiento, al alcanzarlo el reloj real se sigue en orden", () => {
    const clock = fakeClock("2026-12-13T12:00:00.000Z");
    const generate = createIdGenerator(clock.now);
    const ids = Array.from({ length: 5000 }, () => generate());
    clock.at("2026-12-13T12:00:00.001Z");
    ids.push(generate(), generate());
    clock.at("2026-12-13T12:00:00.050Z");
    ids.push(generate());
    expect([...ids].sort()).toEqual(ids);
    expect(idTimestamp(ids.at(-1) ?? "")).toBe(Date.parse("2026-12-13T12:00:00.050Z"));
  });

  test("si el reloj retrocede poco, no genera un ID menor que el anterior", () => {
    const clock = fakeClock("2026-12-13T12:00:10.000Z");
    const generate = createIdGenerator(clock.now);
    const before = generate();
    clock.at("2026-12-13T12:00:09.000Z");
    const after = generate();
    expect(before < after).toBe(true);
    expect(idTimestamp(after)).toBe(idTimestamp(before));
  });

  test(`si el reloj retrocede más de ${MAX_CLOCK_REGRESSION_MS} ms, vuelve a la hora real`, () => {
    const clock = fakeClock("2099-01-01T00:00:00.000Z"); // reloj adelantado por error
    const generate = createIdGenerator(clock.now);
    generate();
    clock.at("2026-12-13T12:00:00.000Z"); // corregido
    expect(idTimestamp(generate())).toBe(Date.parse("2026-12-13T12:00:00.000Z"));
  });

  test("la parte aleatoria cambia entre IDs (no es un simple contador)", () => {
    const generate = createIdGenerator(fakeClock("2026-12-13T12:00:20.000Z").now);
    const tails = new Set(Array.from({ length: 1000 }, () => generate().slice(19)));
    expect(tails.size).toBe(1000);
  });

  test("generadores distintos en el mismo milisegundo no colisionan", () => {
    const now = () => Date.parse("2026-12-13T12:00:30.000Z");
    const a = createIdGenerator(now);
    const b = createIdGenerator(now);
    const ids = Array.from({ length: 2000 }, (_, i) => (i % 2 ? a() : b()));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("idTimestamp", () => {
  test.each([
    "",
    "not-an-id",
    "0190a5f4-5b2c-4c3d-8e4f-0123456789ab", // UUIDv4
    "0190A5F4-5B2C-7C3D-8E4F-0123456789AB", // mayúsculas
    "0190a5f4-5b2c-7c3d-cf4f-0123456789ab", // variante incorrecta
  ])("rechaza lo que no es un UUIDv7 en minúsculas: %p", (value) => {
    expect(() => idTimestamp(value)).toThrow("No es un UUIDv7 válido.");
  });
});
