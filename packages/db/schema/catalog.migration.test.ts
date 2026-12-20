// EPIC-08: restricciones de products y product_images sobre la base migrada (transacción revertida).
import { afterAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { testDatabaseUrl } from "../testing";

const url = testDatabaseUrl();
const uuid7 = () => Bun.randomUUIDv7();

describe.skipIf(!url)("products y product_images en PostgreSQL", () => {
  const sql = postgres(url ?? "", { max: 1, onnotice: () => {} });
  afterAll(() => sql.end());

  test("precio, disponibilidad, publicación, archivo, imágenes y cascadas", async () => {
    const account = `cat-${crypto.randomUUID()}`;
    const profile = uuid7();
    const category = uuid7();
    const rollback = new Error("rollback");
    const codes: Record<string, string | null> = {};
    const after: Record<string, number> = {};
    await sql
      .begin(async (tx) => {
        await tx`insert into users (id, name, email) values (${account}, 'Prueba', ${`${account}@example.invalid`})`;
        await tx`insert into artisan_profiles (id, account_id, display_name, locale) values (${profile}, ${account}, 'Taller', 'es')`;
        const attempt = async (name: string, query: () => Promise<unknown>) => {
          await tx`savepoint s`;
          try {
            await query();
            codes[name] = null;
            await tx`release savepoint s`;
          } catch (error) {
            codes[name] = (error as { code?: string }).code ?? "?";
            await tx`rollback to savepoint s`;
          }
        };
        const insert = (name: string, cols: Record<string, unknown>) =>
          attempt(name, () => {
            const row = {
              id: uuid7(),
              artisan_profile_id: profile,
              name: "Manta",
              locale: "es",
              ...cols,
            };
            return tx`insert into products ${tx(row as Record<string, string>)}`;
          });

        await insert("borrador mínimo", {});
        await insert("precio sin moneda", { price_amount: 1000 });
        await insert("precio cero", { price_amount: 0, price_currency: "PEN" });
        await insert("moneda en minúsculas", { price_amount: 1000, price_currency: "pen" });
        await insert("stock negativo", { stock: -1 });
        await insert("en stock con plazo", { lead_time_min_days: 5 });
        await insert("bajo pedido con stock", { availability: "made_to_order", stock: 3 });
        await insert("plazo invertido", {
          availability: "made_to_order",
          lead_time_min_days: 10,
          lead_time_max_days: 5,
        });
        await insert("plazo excesivo", { availability: "made_to_order", lead_time_min_days: 400 });
        await insert("disponibilidad desconocida", { availability: "preorder" });
        await insert("estado desconocido", { status: "deleted" });
        const published = {
          status: "published",
          published_at: new Date(),
          price_amount: 12000,
          price_currency: "PEN",
          category_id: category,
        };
        await insert("publicado sin precio", {
          ...published,
          price_amount: null,
          price_currency: null,
        });
        await insert("publicado sin categoría", { ...published, category_id: null });
        await insert("publicado en stock sin stock", { ...published });
        await insert("publicado sin fecha", { ...published, stock: 1, published_at: null });
        await insert("publicado completo", { ...published, stock: 2 });
        await insert("bajo pedido publicado", {
          ...published,
          availability: "made_to_order",
          lead_time_min_days: 7,
          lead_time_max_days: 21,
        });
        await insert("archivado sin fecha", { status: "archived" });
        await insert("perfil inexistente", { artisan_profile_id: uuid7() });

        const product = uuid7();
        await tx`insert into products (id, artisan_profile_id, name, locale) values (${product}, ${profile}, 'Cántaro', 'es')`;
        const image = (cols: Record<string, unknown>) =>
          tx`insert into product_images ${tx({ id: uuid7(), product_id: product, storage_key: `k-${uuid7()}`, content_type: "image/jpeg", byte_size: 10, width: 10, height: 10, position: 0, ...cols } as unknown as Record<string, string>)}`;
        await attempt("imagen válida", () => image({}));
        await attempt("imagen gif", () => image({ content_type: "image/gif" }));
        await attempt("imagen sin tamaño", () => image({ byte_size: 0 }));
        await attempt("clave repetida", async () => {
          await image({ storage_key: "dup" });
          await image({ storage_key: "dup" });
        });

        await tx`delete from products where id = ${product}`;
        after.images = (
          await tx`select count(*)::int as n from product_images where product_id = ${product}`
        )[0]!.n;
        await tx`delete from users where id = ${account}`;
        after.products = (
          await tx`select count(*)::int as n from products where artisan_profile_id = ${profile}`
        )[0]!.n;
        throw rollback;
      })
      .catch((error: unknown) => {
        if (error !== rollback) throw error;
      });

    expect(codes).toEqual({
      "borrador mínimo": null,
      "precio sin moneda": "23514",
      "precio cero": "23514",
      "moneda en minúsculas": "23514",
      "stock negativo": "23514",
      "en stock con plazo": "23514",
      "bajo pedido con stock": "23514",
      "plazo invertido": "23514",
      "plazo excesivo": "23514",
      "disponibilidad desconocida": "23514",
      "estado desconocido": "23514",
      "publicado sin precio": "23514",
      "publicado sin categoría": "23514",
      "publicado en stock sin stock": "23514",
      "publicado sin fecha": "23514",
      "publicado completo": null,
      "bajo pedido publicado": null,
      "archivado sin fecha": "23514",
      "perfil inexistente": "23503",
      "imagen válida": null,
      "imagen gif": "23514",
      "imagen sin tamaño": "23514",
      "clave repetida": "23505",
    });
    expect(after).toEqual({ images: 0, products: 0 });
  });
});
