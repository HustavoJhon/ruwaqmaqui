import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProductForm } from "./ProductForm";

const term = (id: string, name: string) => ({ id, slug: id, name, description: "", locale: "es" });

const render = (overrides = {}) =>
  renderToStaticMarkup(
    <ProductForm
      initial={{
        name: "Manta",
        description: "",
        story: "",
        locale: "es",
        categoryId: "cat",
        craftId: "c",
        techniqueIds: ["t"],
        materialIds: [],
        regionId: null,
        locality: "",
        community: "",
        price: { amount: 4500, currency: "JPY" },
        availability: "ready_to_ship",
        stock: 3,
        leadTimeMinDays: null,
        leadTimeMaxDays: null,
        ...overrides,
      }}
      categories={[term("cat", "Decoración")]}
      crafts={[term("c", "Cerámica")]}
      materials={[term("m", "Arcilla")]}
      regions={[{ ...term("r", "Puno"), countryCode: "PE" }]}
      techniques={[{ ...term("t", "Torno"), craftId: "c" }]}
      submitLabel="Save changes"
      pendingLabel="Saving…"
      onSave={async () => ({ ok: false, failure: { kind: "unavailable" } })}
      onSaved={() => {}}
    />,
  );

test("precarga el producto: precio exacto en su moneda, técnicas del oficio y stock", () => {
  const html = render();
  expect(html).toContain('value="Manta"');
  expect(html).toContain('<option value="JPY" selected="">JPY · Japanese yen</option>');
  expect(html).toContain('value="4500"');
  expect(html).toContain("Whole numbers only");
  expect(html).toContain(`name="techniqueIds" checked="" value="t"`);
  expect(html).toContain('name="stock"');
  expect(html).not.toContain('name="leadTimeMinDays"');
});

test("bajo pedido muestra el plazo en lugar del stock", () => {
  const html = render({
    availability: "made_to_order",
    stock: null,
    leadTimeMinDays: 7,
    leadTimeMaxDays: 14,
  });
  expect(html).toContain('name="leadTimeMinDays"');
  expect(html).toContain('value="14"');
  expect(html).not.toContain('name="stock"');
});
