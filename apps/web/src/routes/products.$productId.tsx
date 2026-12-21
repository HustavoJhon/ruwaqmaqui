import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ProductArticle } from "../components/ProductArticle";
import { ProductEntry } from "../components/ProductEntry";
import { catalog } from "../lib/catalog";

export const Route = createFileRoute("/products/$productId")({
  loader: async ({ params }) => {
    const product = await catalog.getPublic(params.productId);
    if (!product) throw notFound();
    // Más piezas del mismo artesano: la autoría es la forma natural de seguir explorando.
    const more = await catalog.search({ artisanId: product.artisan.id }).then(
      (page) => page.products.filter((p) => p.id !== product.id).slice(0, 3),
      () => [],
    );
    return { product, more };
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
        It may have been unpublished or archived. <Link to="/products">See the catalog</Link>
      </p>
    </main>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product, more } = Route.useLoaderData();
  return (
    <main>
      <p className="breadcrumb">
        <Link to="/products">← Catalog</Link>
      </p>
      <ProductArticle
        product={product}
        artisan={product.artisan}
        linkArtisan={(children) => (
          <Link to="/artisans/$profileId" params={{ profileId: product.artisan.id }}>
            {children}
          </Link>
        )}
      />
      {more.length > 0 && (
        <section className="more-from" aria-labelledby="more-heading">
          <h2 id="more-heading">
            More by <span lang={product.artisan.locale}>{product.artisan.displayName}</span>
          </h2>
          <div className="entries entries-compact">
            {more.map((p) => (
              <ProductEntry
                key={p.id}
                product={p}
                hideArtisan
                link={(children) => (
                  <Link
                    to="/products/$productId"
                    params={{ productId: p.id }}
                    className="entry-link"
                  >
                    {children}
                  </Link>
                )}
              />
            ))}
          </div>
          <p>
            <Link to="/artisans/$profileId" params={{ profileId: product.artisan.id }}>
              Meet the artisan →
            </Link>
          </p>
        </section>
      )}
    </main>
  );
}
