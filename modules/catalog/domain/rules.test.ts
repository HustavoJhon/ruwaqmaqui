import { describe, expect, test } from "bun:test";
import { minorToDecimal, normalizeSearchText, parseMoneyInput } from "./rules";

describe("precios sin coma flotante", () => {
  test.each([
    ["120", "PEN", 12000],
    ["120.5", "PEN", 12050],
    ["120,50", "PEN", 12050],
    ["0.10", "USD", 10],
    ["4500", "JPY", 4500],
    ["19990", "CLP", 19990],
    ["  35.00 ", "EUR", 3500],
  ] as const)("%s %s → %i", (text, currency, minor) => {
    expect(parseMoneyInput(text, currency)).toBe(minor);
  });

  test.each([
    ["", "PEN"],
    ["0", "PEN"],
    ["-5", "PEN"],
    ["1.234", "PEN"],
    ["1,234.50", "PEN"],
    ["12.5", "JPY"],
    ["1e3", "USD"],
    ["999999999999", "PEN"],
    ["abc", "PEN"],
  ] as const)("rechaza %j en %s", (text, currency) => {
    expect(parseMoneyInput(text, currency)).toBeNull();
  });

  test("ida y vuelta exacta", () => {
    expect(minorToDecimal(12050, "PEN")).toBe("120.50");
    expect(minorToDecimal(5, "USD")).toBe("0.05");
    expect(minorToDecimal(4500, "JPY")).toBe("4500");
    // 0.1 + 0.2 en float no es 0.3; en unidades menores sí.
    expect(parseMoneyInput("0.30", "USD")).toBe(
      parseMoneyInput("0.10", "USD")! + parseMoneyInput("0.20", "USD")!,
    );
  });
});

test("normalizeSearchText quita tildes, mayúsculas y espacios de más", () => {
  expect(normalizeSearchText("  Cerámica   de PUCARÁ  ")).toBe("ceramica de pucara");
  expect(normalizeSearchText("Añil y cochinilla")).toBe("anil y cochinilla");
});

test("las reglas compartidas con el navegador no importan nada", async () => {
  for (const file of ["../rules.ts", "./rules.ts"]) {
    const source = await Bun.file(new URL(file, import.meta.url)).text();
    expect(source.match(/^\s*import\s.+$/gm) ?? []).toEqual([]);
    expect(
      (source.match(/from\s+"([^"]+)"/g) ?? []).filter((m) => !m.includes("./domain/rules")),
    ).toEqual([]);
  }
});
