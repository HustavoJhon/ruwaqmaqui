import { describe, expect, test } from "bun:test";
import {
  charCount,
  issueMessage,
  issuesToErrors,
  missingMessages,
  paragraphs,
  PROFILE_LIMITS,
  readProfileForm,
  validateProfile,
} from "./profile-form";

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
};

describe("readProfileForm", () => {
  test("lee campos, listas y vacíos como null", () => {
    expect(
      readProfileForm(
        form([
          ["displayName", "  Rosa Quispe "],
          ["workshopName", "  "],
          ["bio", " Tejedora. "],
          ["locale", "qu"],
          ["craftId", "c1"],
          ["techniqueIds", "t1"],
          ["techniqueIds", "t2"],
          ["materialIds", "m1"],
          ["regionId", ""],
          ["locality", " Chinchero "],
        ]),
      ),
    ).toEqual({
      displayName: "Rosa Quispe",
      workshopName: null,
      bio: "Tejedora.",
      story: "",
      locale: "qu",
      craftId: "c1",
      techniqueIds: ["t1", "t2"],
      materialIds: ["m1"],
      regionId: null,
      locality: "Chinchero",
      community: "",
    });
  });

  test("sin idioma elegido, español", () => {
    expect(readProfileForm(form([])).locale).toBe("es");
  });
});

describe("validateProfile", () => {
  const base = readProfileForm(form([["displayName", "Rosa"]]));

  test("un borrador con solo el nombre es válido", () => {
    expect(validateProfile(base)).toEqual({});
  });

  test("nombre obligatorio y longitudes máximas", () => {
    expect(
      validateProfile({
        ...base,
        displayName: "",
        bio: "x".repeat(PROFILE_LIMITS.bioMax + 1),
        materialIds: Array.from({ length: PROFILE_LIMITS.materialsMax + 1 }, (_, i) => `m${i}`),
      }),
    ).toEqual({
      displayName: "Enter your public name.",
      bio: `Short biography can be at most ${PROFILE_LIMITS.bioMax} characters.`,
      materialIds: `Choose at most ${PROFILE_LIMITS.materialsMax} materials.`,
    });
  });

  test("los caracteres se cuentan como se ven", () => {
    expect(charCount("ñandú")).toBe(5);
    expect(
      validateProfile({ ...base, displayName: "ñ".repeat(PROFILE_LIMITS.displayNameMax) }),
    ).toEqual({});
  });
});

describe("mensajes", () => {
  test("cada código del servidor tiene un mensaje legible", () => {
    expect(issueMessage({ field: "techniqueIds", code: "not_in_craft" })).toBe(
      "Choose techniques from your main craft.",
    );
    expect(issueMessage({ field: "regionId", code: "unknown_term" })).toBe(
      "This region is no longer available. Choose another one.",
    );
    expect(issueMessage({ field: "displayName", code: "too_short", limit: 2 })).toBe(
      "Public name must be at least 2 characters.",
    );
  });

  test("un mensaje por campo: el primero", () => {
    expect(
      issuesToErrors([
        { field: "bio", code: "too_long", limit: 600 },
        { field: "bio", code: "invalid" },
      ]),
    ).toEqual({ bio: "Short biography can be at most 600 characters." });
  });

  test("lo que falta para publicar", () => {
    expect(missingMessages(["bio", "craftId", "regionId"])).toEqual([
      `A short biography of at least ${PROFILE_LIMITS.bioMin} characters`,
      "Your main craft",
      "Your region",
    ]);
  });

  test("párrafos de la historia", () => {
    expect(paragraphs("Uno.\n\n\nDos\ncon salto.\n\n")).toEqual(["Uno.", "Dos\ncon salto."]);
  });
});
