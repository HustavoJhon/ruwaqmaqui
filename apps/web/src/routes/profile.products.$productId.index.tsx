import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { GalleryEditor } from "../components/GalleryEditor";
import { ProductForm } from "../components/ProductForm";
import { ProductStatusPanel } from "../components/ProductStatusPanel";
import { authClient } from "../lib/auth";
import { catalog, type OwnerProductView, type ProductResult } from "../lib/catalog";
import { craftTaxonomy } from "../lib/craft-taxonomy";
import { missingMessages } from "../lib/product-form";

export const Route = createFileRoute("/profile/products/$productId/")({
  validateSearch: (search: Record<string, unknown>): { created?: boolean } => ({
    created: search.created === true || search.created === "true" ? true : undefined,
  }),
  loader: async ({ params }) => {
    const user = await authClient.getSession();
    if (!user)
      throw redirect({
        to: "/login",
        search: { redirect: `/profile/products/${params.productId}` },
      });
    const product = await catalog.getOwn(params.productId);
    if (!product) throw notFound();
    const craftId = product.content.craftId;
    const [categories, crafts, materials, regions, craft] = await Promise.all([
      craftTaxonomy.listCategories(),
      craftTaxonomy.listCrafts(),
      craftTaxonomy.listMaterials(),
      craftTaxonomy.listRegions(),
      craftId ? craftTaxonomy.getCraftWithTechniques(craftId) : Promise.resolve(null),
    ]);
    return { product, categories, crafts, materials, regions, techniques: craft?.techniques ?? [] };
  },
  pendingComponent: () => (
    <main>
      <p>Loading piece…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">This piece could not be loaded. Please try again.</p>
    </main>
  ),
  notFoundComponent: () => (
    <main>
      <h1>Piece not found</h1>
      <p>
        It doesn't exist or it isn't yours. <Link to="/profile/products">Back to your pieces</Link>
      </p>
    </main>
  ),
  component: ProductEditor,
});

const FAILURES = {
  signed_out: "Your session has ended. Sign in again.",
  not_found: "This piece could not be found. Reload the page.",
  profile_required: "Create your artisan profile first.",
  state: "This piece changed elsewhere. Reload the page.",
  invalid: "Something went wrong. Reload the page.",
  too_large: "Something went wrong. Reload the page.",
  unavailable: "That didn't work. Check your connection and try again.",
} as const;

function ProductEditor() {
  const data = Route.useLoaderData();
  const { created } = Route.useSearch();
  const [product, setProduct] = useState<OwnerProductView>(data.product);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | undefined>(
    created ? { kind: "ok", text: "Draft saved. Add photos to bring it to life." } : undefined,
  );

  async function run(action: () => Promise<ProductResult>, success: string) {
    setBusy(true);
    setMessage(undefined);
    const result = await action();
    setBusy(false);
    if (result.ok) {
      setProduct(result.product);
      setMessage({ kind: "ok", text: success });
      return;
    }
    const f = result.failure;
    setMessage({
      kind: "error",
      text:
        f.kind === "incomplete"
          ? `Add before publishing: ${missingMessages(f.missing).join(", ").toLowerCase()}.`
          : FAILURES[f.kind],
    });
  }

  const id = product.id;
  return (
    <main>
      <p className="breadcrumb">
        <Link to="/profile/products">← Your pieces</Link>
      </p>
      <p className="eyebrow">Piece</p>
      <h1 lang={product.content.locale}>{product.content.name}</h1>
      <hr className="rule" />
      <div className="editor">
        <div className="editor-main">
          <GalleryEditor
            product={product}
            onChange={(next) => {
              setProduct(next);
              setMessage(undefined);
            }}
          />
          <ProductForm
            // Tras guardar, el formulario conserva lo escrito; solo se recrea al cambiar de pieza.
            key={id}
            initial={product.content}
            categories={data.categories}
            crafts={data.crafts}
            materials={data.materials}
            regions={data.regions}
            techniques={data.techniques}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSave={(content) => catalog.update(id, content)}
            onSaved={(saved) => {
              setProduct(saved);
              setMessage(undefined);
            }}
            onDirtyChange={setDirty}
          />
        </div>
        <aside className="sidebar">
          <ProductStatusPanel
            product={product}
            dirty={dirty}
            busy={busy}
            message={message}
            onPublish={() => run(() => catalog.publish(id), "Published. It's now in the catalog.")}
            onUnpublish={() => run(() => catalog.unpublish(id), "Unpublished. It's a draft again.")}
            onArchive={() => {
              if (
                window.confirm(
                  "Archive this piece? It will leave the catalog; you can restore it later.",
                )
              )
                void run(() => catalog.archive(id), "Archived.");
            }}
            onRestore={() => run(() => catalog.restore(id), "Restored as a draft.")}
            links={
              <>
                <p>
                  <Link to="/profile/products/$productId/preview" params={{ productId: id }}>
                    Preview this piece →
                  </Link>
                </p>
                {product.status === "published" && (
                  <p>
                    <Link to="/products/$productId" params={{ productId: id }}>
                      View it in the catalog →
                    </Link>
                  </p>
                )}
              </>
            }
          />
        </aside>
      </div>
    </main>
  );
}
