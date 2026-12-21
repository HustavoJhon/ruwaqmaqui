import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { ProductArticle } from "../components/ProductArticle";
import { ProductStatusBadge } from "../components/ProductStatusPanel";
import { artisanProfiles } from "../lib/artisan-profiles";
import { authClient } from "../lib/auth";
import { catalog } from "../lib/catalog";

export const Route = createFileRoute("/profile/products/$productId/preview")({
  loader: async ({ params }) => {
    const user = await authClient.getSession();
    if (!user)
      throw redirect({
        to: "/login",
        search: { redirect: `/profile/products/${params.productId}/preview` },
      });
    const [product, profile] = await Promise.all([
      catalog.getOwn(params.productId),
      artisanProfiles.getOwn(),
    ]);
    if (!product || !profile) throw notFound();
    return { product, profile };
  },
  pendingComponent: () => (
    <main>
      <p>Loading preview…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">The preview could not be loaded. Please try again.</p>
    </main>
  ),
  notFoundComponent: () => (
    <main>
      <h1>Piece not found</h1>
      <p>
        <Link to="/profile/products">Back to your pieces</Link>
      </p>
    </main>
  ),
  component: Preview,
});

function Preview() {
  const { product, profile } = Route.useLoaderData();
  return (
    <main>
      <div className="preview-banner" role="note">
        <div>
          <strong>Preview</strong> <ProductStatusBadge status={product.status} />
          <p className="muted">
            {product.status === "published"
              ? "This is the piece as visitors see it."
              : "This is how the piece will look once it is published. Only you can see it."}
          </p>
        </div>
        <div className="actions">
          <Link
            to="/profile/products/$productId"
            params={{ productId: product.id }}
            className="button button-secondary"
          >
            Back to editing
          </Link>
          {product.status === "published" && (
            <Link to="/products/$productId" params={{ productId: product.id }} className="button">
              View in the catalog
            </Link>
          )}
        </div>
      </div>
      <ProductArticle product={product.display} artisan={profile.display} />
    </main>
  );
}
