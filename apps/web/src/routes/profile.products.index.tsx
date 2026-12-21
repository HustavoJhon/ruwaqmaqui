import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ProductStatusBadge } from "../components/ProductStatusPanel";
import { artisanProfiles } from "../lib/artisan-profiles";
import { authClient } from "../lib/auth";
import { catalog } from "../lib/catalog";
import { availabilityText, formatPrice } from "../lib/product-form";

export const Route = createFileRoute("/profile/products/")({
  loader: async () => {
    const user = await authClient.getSession();
    if (!user) throw redirect({ to: "/login", search: { redirect: "/profile/products" } });
    const [profile, products] = await Promise.all([artisanProfiles.getOwn(), catalog.listOwn()]);
    return { profile, products: products ?? [] };
  },
  pendingComponent: () => (
    <main>
      <p>Loading your pieces…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">Your pieces could not be loaded. Please try again.</p>
    </main>
  ),
  component: MyProducts,
});

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function MyProducts() {
  const { profile, products } = Route.useLoaderData();

  if (!profile)
    return (
      <main>
        <p className="eyebrow">Your pieces</p>
        <h1>Start with your artisan profile</h1>
        <p className="lede">
          Every piece in the catalog is signed by its maker. Create your artisan profile first; then
          you can add your pieces.
        </p>
        <p>
          <Link to="/profile" className="button">
            Create your profile
          </Link>
        </p>
      </main>
    );

  const counts = {
    published: products.filter((p) => p.status === "published").length,
    draft: products.filter((p) => p.status === "draft").length,
    archived: products.filter((p) => p.status === "archived").length,
  };

  return (
    <main>
      <p className="eyebrow">Your pieces</p>
      <div className="page-heading">
        <h1>Pieces by {profile.content.displayName}</h1>
        <Link to="/profile/products/new" className="button">
          Add a piece
        </Link>
      </div>
      {profile.status !== "published" && (
        <p className="notice" role="note">
          Your artisan profile isn't published yet, so your pieces can't be published either. You
          can prepare them as drafts meanwhile. <Link to="/profile">Finish your profile →</Link>
        </p>
      )}
      <p className="muted">
        {counts.published} published · {counts.draft} {counts.draft === 1 ? "draft" : "drafts"} ·{" "}
        {counts.archived} archived
      </p>

      {products.length === 0 ? (
        <div className="empty-state">
          <p>You haven't added any pieces yet.</p>
          <p>
            <Link to="/profile/products/new">Add your first piece</Link>
          </p>
        </div>
      ) : (
        <ul className="owner-list">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                to="/profile/products/$productId"
                params={{ productId: p.id }}
                className="owner-row"
              >
                <span className="owner-thumb">
                  {p.image ? (
                    <img src={p.image.url} alt="" loading="lazy" />
                  ) : (
                    <span>No photo</span>
                  )}
                </span>
                <span className="owner-row-body">
                  <span className="owner-row-name">{p.name}</span>
                  <span className="muted">
                    {[
                      p.price ? formatPrice(p.price) : "No price",
                      availabilityText({ ...p, leadTime: null }),
                    ].join(" · ")}
                  </span>
                  {p.status === "draft" && p.missingCount > 0 && (
                    <span className="muted">
                      {p.missingCount === 1 ? "1 thing" : `${p.missingCount} things`} left to
                      publish
                    </span>
                  )}
                </span>
                <span className="owner-row-side">
                  <ProductStatusBadge status={p.status} />
                  <small className="muted">Edited {dateFormat.format(new Date(p.updatedAt))}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
