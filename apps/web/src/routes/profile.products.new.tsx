import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { ProductForm } from "../components/ProductForm";
import { artisanProfiles } from "../lib/artisan-profiles";
import { authClient } from "../lib/auth";
import { catalog, type ProductContent } from "../lib/catalog";
import { craftTaxonomy } from "../lib/craft-taxonomy";

export const Route = createFileRoute("/profile/products/new")({
  loader: async () => {
    const user = await authClient.getSession();
    if (!user) throw redirect({ to: "/login", search: { redirect: "/profile/products/new" } });
    const profile = await artisanProfiles.getOwn();
    if (!profile) throw redirect({ to: "/profile/products" });
    const craftId = profile.content.craftId;
    const [categories, crafts, materials, regions, craft] = await Promise.all([
      craftTaxonomy.listCategories(),
      craftTaxonomy.listCrafts(),
      craftTaxonomy.listMaterials(),
      craftTaxonomy.listRegions(),
      craftId ? craftTaxonomy.getCraftWithTechniques(craftId) : Promise.resolve(null),
    ]);
    return { profile, categories, crafts, materials, regions, techniques: craft?.techniques ?? [] };
  },
  pendingComponent: () => (
    <main>
      <p>Loading…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">The form could not be loaded. Please try again.</p>
    </main>
  ),
  component: NewProduct,
});

function NewProduct() {
  const data = Route.useLoaderData();
  const navigate = useNavigate();
  const p = data.profile.content;
  // El oficio, los materiales y el origen parten del perfil del artesano: casi siempre coinciden.
  const initial: ProductContent = {
    name: "",
    description: "",
    story: "",
    locale: p.locale,
    categoryId: null,
    craftId: p.craftId,
    techniqueIds: [],
    materialIds: p.materialIds,
    regionId: p.regionId,
    locality: p.locality,
    community: p.community,
    price: null,
    availability: "ready_to_ship",
    stock: null,
    leadTimeMinDays: null,
    leadTimeMaxDays: null,
  };

  return (
    <main>
      <p className="breadcrumb">
        <Link to="/profile/products">← Your pieces</Link>
      </p>
      <p className="eyebrow">New piece</p>
      <h1>Add a piece</h1>
      <p className="lede">
        Start with its name; save a draft and add the photos next. Craft and origin start from your
        profile, so change them if this piece is different.
      </p>
      <hr className="rule" />
      <div className="editor">
        <ProductForm
          initial={initial}
          categories={data.categories}
          crafts={data.crafts}
          materials={data.materials}
          regions={data.regions}
          techniques={data.techniques}
          submitLabel="Save draft and add photos"
          pendingLabel="Saving…"
          onSave={catalog.create}
          onSaved={(product) =>
            navigate({
              to: "/profile/products/$productId",
              params: { productId: product.id },
              search: { created: true },
            })
          }
        />
        <aside className="sidebar">
          <section className="panel">
            <h2>How publishing works</h2>
            <ol className="muted">
              <li>Save a draft. Only you can see it.</li>
              <li>Add at least one photo, a description, a category and a price.</li>
              <li>Preview it, then publish it to the catalog.</li>
              <li>Your artisan profile has to be published too.</li>
            </ol>
          </section>
        </aside>
      </div>
    </main>
  );
}
