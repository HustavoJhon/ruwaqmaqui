import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ProfileDisplay } from "../lib/artisan-profiles";
import { originLine, ProfileArticle } from "./ProfileArticle";

const term = (id: string, name: string, locale = "es") => ({ id, name, locale });

const full: ProfileDisplay = {
  displayName: "Rosa Quispe",
  workshopName: "Away Wasi",
  bio: "Tejo en telar de cintura.",
  story: "Aprendí de mi abuela.\n\nHoy enseño a mis hijas.",
  locale: "qu",
  craft: term("c", "Textilería"),
  techniques: [term("t", "Telar de cintura")],
  materials: [term("m", "Fibra de alpaca")],
  region: { ...term("r", "Cusco"), countryCode: "PE" },
  locality: "Chinchero",
  community: "Umasbamba",
};

describe("ProfileArticle", () => {
  test("muestra nombre, taller, historia en párrafos, términos y origen, con su idioma", () => {
    const html = renderToStaticMarkup(<ProfileArticle profile={full} />);
    expect(html).toContain('<h1 lang="qu">Rosa Quispe</h1>');
    expect(html).toContain("Away Wasi");
    expect(html).toContain("<p>Aprendí de mi abuela.</p><p>Hoy enseño a mis hijas.</p>");
    expect(html).toContain("Telar de cintura");
    expect(html).toContain("Fibra de alpaca");
    expect(html).toContain("Chinchero, Cusco, Peru");
    expect(html).toContain("Umasbamba");
    expect(html).toContain("Quechua");
    expect(html).toContain("Textilería · Chinchero, Cusco, Peru");
  });

  test("un borrador casi vacío se muestra sin huecos rotos", () => {
    const html = renderToStaticMarkup(
      <ProfileArticle
        profile={{
          ...full,
          workshopName: null,
          bio: "",
          story: "",
          craft: null,
          techniques: [],
          materials: [],
          region: null,
          locality: "",
          community: "",
        }}
      />,
    );
    expect(html).toContain("No biography yet.");
    expect(html).toContain("hasn&#x27;t shared their story yet");
    expect(html).not.toContain("Techniques");
    expect(html).not.toContain("Origin");
    expect(html).toContain('<p class="eyebrow">Artisan</p>');
  });

  test("el texto del artesano se escapa: no se interpreta como HTML", () => {
    const html = renderToStaticMarkup(
      <ProfileArticle profile={{ ...full, displayName: "<script>alert(1)</script>" }} />,
    );
    expect(html).not.toContain("<script>");
  });
});

test("originLine une localidad, región y país omitiendo lo vacío", () => {
  expect(originLine({ locality: "", region: null })).toBe("");
  expect(originLine({ locality: "Pucará", region: null })).toBe("Pucará");
  expect(
    originLine({
      locality: "",
      region: { id: "r", name: "Puno", locale: "es", countryCode: "BO" },
    }),
  ).toBe("Puno, BO");
});
