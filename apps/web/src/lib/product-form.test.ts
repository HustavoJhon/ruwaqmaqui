import { describe, expect, test } from "bun:test";
import {
  availabilityText,
  formatPrice,
  issueMessage,
  missingMessages,
  priceToInput,
  readProductForm,
  validateProduct,
} from "./product-form";

const form = (entries: [string, string][]) => {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
};

describe("readProductForm", () => {
  test("convierte el precio a unidades menores sin coma flotante y descarta los campos del otro modo", () => {
    const { content, price } = readProductForm(
      form([
        ["name", "  Manta  "],
        ["priceAmount", "120,50"],
        ["priceCurrency", "PEN"],
        ["availability", "ready_to_ship"],
        ["stock", "3"],
        ["leadTimeMinDays", "10"],
        ["materialIds", "a"],
        ["materialIds", "b"],
      ]),
    );
    expect(content).toMatchObject({
      name: "Manta",
      price: { amount: 12050, currency: "PEN" },
      stock: 3,
      leadTimeMinDays: null,
      materialIds: ["a", "b"],
      categoryId: null,
      locale: "es",
    });
    expect(price).toEqual({ amount: "120,50", currency: "PEN" });
  });

  test("bajo pedido: plazo y sin stock; un precio vacío es null", () => {
    const { content } = readProductForm(
      form([
        ["name", "Manta"],
        ["availability", "made_to_order"],
        ["stock", "3"],
        ["leadTimeMinDays", "10"],
        ["leadTimeMaxDays", "20"],
        ["priceCurrency", "USD"],
      ]),
    );
    expect(content).toMatchObject({
      stock: null,
      leadTimeMinDays: 10,
      leadTimeMaxDays: 20,
      price: null,
    });
  });
});

describe("validateProduct", () => {
  const base = () =>
    readProductForm(
      form([
        ["name", "Manta"],
        ["priceCurrency", "PEN"],
      ]),
    );

  test("un borrador con nombre es válido", () => {
    const { content, price } = base();
    expect(validateProduct(content, price)).toEqual({});
  });

  test("precio mal escrito, stock no entero y plazo invertido", () => {
    const { content, price } = readProductForm(
      form([
        ["name", "M"],
        ["priceAmount", "1.234,50"],
        ["priceCurrency", "PEN"],
        ["stock", "2.5"],
      ]),
    );
    const errors = validateProduct(content, price);
    expect(Object.keys(errors).sort()).toEqual(["name", "price", "stock"]);
    expect(errors.price).toContain("without thousands separators");
    const made = readProductForm(
      form([
        ["name", "Manta"],
        ["availability", "made_to_order"],
        ["leadTimeMinDays", "30"],
        ["leadTimeMaxDays", "5"],
      ]),
    );
    expect(validateProduct(made.content, made.price).leadTime).toContain("can't be smaller");
  });

  test("en JPY no se admiten decimales", () => {
    const { content, price } = readProductForm(
      form([
        ["name", "Cuenco"],
        ["priceAmount", "4500.5"],
        ["priceCurrency", "JPY"],
      ]),
    );
    expect(validateProduct(content, price).price).toBeDefined();
  });
});

test("mensajes del servidor y requisitos de publicación", () => {
  expect(issueMessage({ field: "images", code: "too_small", limit: 200 })).toContain("200 pixels");
  expect(issueMessage({ field: "techniqueIds", code: "not_in_craft" })).toContain("selected craft");
  expect(missingMessages(["images", "artisanProfile"])).toEqual([
    "At least one photo",
    "Your artisan profile must be published",
  ]);
});

test("precios: formato del idioma, exactos y en la moneda del artesano", () => {
  expect(formatPrice({ amount: 12050, currency: "PEN" }, "en")).toBe("PEN\u00a0120.50");
  expect(formatPrice({ amount: 12050, currency: "USD" }, "en")).toBe("$120.50");
  expect(formatPrice({ amount: 4500, currency: "JPY" }, "en")).toBe("¥4,500");
  expect(formatPrice({ amount: 999999999999, currency: "EUR" }, "en")).toBe("€9,999,999,999.99");
  expect(priceToInput({ amount: 5, currency: "USD" })).toBe("0.05");
  expect(priceToInput(null)).toBe("");
});

test("disponibilidad en una frase", () => {
  expect(availabilityText({ availability: "ready_to_ship", stock: 1, leadTime: null })).toBe(
    "Ready to ship · one of a kind",
  );
  expect(availabilityText({ availability: "ready_to_ship", stock: 0, leadTime: null })).toBe(
    "Sold out for now",
  );
  expect(
    availabilityText({
      availability: "made_to_order",
      stock: null,
      leadTime: { minDays: 10, maxDays: 20 },
    }),
  ).toBe("Made to order in 10–20 days");
});
