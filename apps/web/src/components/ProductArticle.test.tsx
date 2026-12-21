import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ProductCardView, ProductDisplay } from "../lib/catalog";
import { ProductArticle } from "./ProductArticle";
import { ProductEntry } from "./ProductEntry";

const term = (id: string, name: string, locale = "es") => ({ id, name, locale });
const image = (id: string, altText = "") => ({
  id,
  url: `/api/catalog/media/products/p/${id}.png`,
  width: 800,
  height: 1000,
  altText,
});

const product: ProductDisplay = {
  name: "Jarra vidriada",
  description: "Jarra de cerámica vidriada en verde.",
  story: "La hacemos para la Candelaria.\n\nLleva la marca del taller.",
  locale: "es",
  category: term("cat", "Vajilla y cocina"),
  craft: term("c", "Cerámica"),
  techniques: [term("t", "Torno")],
  materials: [term("m", "Arcilla")],
  region: { ...term("r", "Puno"), countryCode: "PE" },
  locality: "Pucará",
  community: "Santiago de Pupuja",
  price: { amount: 12050, currency: "PEN" },
  availability: "made_to_order",
  stock: null,
  leadTime: { minDays: 10, maxDays: 20 },
  images: [image("a", "La jarra de frente"), image("b")],
};

const artisan = {
  displayName: "Rosa Quispe",
  workshopName: "Taller Quispe",
  locale: "qu",
  craft: term("c", "Cerámica"),
  region: { ...term("r", "Puno"), countryCode: "PE" },
  locality: "Pucará",
};

describe("ProductArticle", () => {
  test("foto, autoría enlazada, precio con su moneda, disponibilidad, historia y origen", () => {
    const html = renderToStaticMarkup(
      <ProductArticle
        product={product}
        artisan={artisan}
        linkArtisan={(c) => <a href="/artisans/x">{c}</a>}
      />,
    );
    expect(html).toContain('<h1 lang="es">Jarra vidriada</h1>');
    expect(html).toContain('alt="La jarra de frente"');
    expect(html).toContain('<a href="/artisans/x">Rosa Quispe</a>');
    expect(html).toContain("Peruvian sol (PEN)");
    expect(html).toContain("The currency you pay in is confirmed at checkout");
    expect(html).toContain("Made to order in 10–20 days");
    expect(html).toContain(
      "<p>La hacemos para la Candelaria.</p><p>Lleva la marca del taller.</p>",
    );
    expect(html).toContain("Pucará, Puno, Peru");
    expect(html).toContain("Santiago de Pupuja");
    expect(html).toContain("Show photo 2 of 2");
    expect(html).not.toMatch(/add to cart|buy now/i);
  });

  test("borrador sin fotos, precio ni historia se muestra sin huecos rotos", () => {
    const html = renderToStaticMarkup(
      <ProductArticle
        product={{ ...product, images: [], price: null, story: "", techniques: [], materials: [] }}
        artisan={{ ...artisan, workshopName: null }}
      />,
    );
    expect(html).toContain("No photos yet");
    expect(html).toContain("No price yet.");
    expect(html).toContain("hasn&#x27;t told this piece&#x27;s story yet");
    expect(html).not.toContain("<h2>Techniques</h2>");
  });
});

describe("ProductEntry", () => {
  const card: ProductCardView = {
    id: "p",
    name: "Manta",
    locale: "es",
    category: term("cat", "Textiles para el hogar"),
    craft: term("c", "Textilería"),
    region: { ...term("r", "Cusco"), countryCode: "PE" },
    locality: "Chinchero",
    price: { amount: 30000, currency: "USD" },
    availability: "ready_to_ship",
    inStock: false,
    leadTime: null,
    image: image("a", "Manta doblada"),
    artisan: { id: "a", displayName: "Juana Mamani", workshopName: null, locale: "es" },
  };

  test("foto primero, autoría, origen y precio; agotado se indica", () => {
    const html = renderToStaticMarkup(
      <ProductEntry product={card} link={(c) => <a href="/products/p">{c}</a>} />,
    );
    expect(html.indexOf("<img")).toBeLessThan(html.indexOf("Manta</h2>"));
    expect(html).toContain('by <span lang="es">Juana Mamani</span>');
    expect(html).toContain("Textilería · Chinchero, Cusco, Peru");
    expect(html).toContain("$300.00");
    expect(html).toContain("Sold out for now");
  });

  test("en la página del artesano se omite su nombre", () => {
    const html = renderToStaticMarkup(
      <ProductEntry product={{ ...card, image: null }} hideArtisan link={(c) => c} />,
    );
    expect(html).not.toContain("Juana Mamani");
    expect(html).toContain("No photo");
  });
});
