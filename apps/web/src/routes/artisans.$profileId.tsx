import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ProductEntry } from "../components/ProductEntry";
import { ProfileArticle } from "../components/ProfileArticle";
import { artisanProfiles } from "../lib/artisan-profiles";
import { catalog } from "../lib/catalog";

export const Route = createFileRoute("/artisans/$profileId")({
  loader: async ({ params }) => {
    const [profile, pieces] = await Promise.all([
      artisanProfiles.getPublic(params.profileId),
      // Las piezas no deben impedir ver el perfil: si fallan, la página se muestra sin ellas.
      catalog.search({ artisanId: params.profileId }).catch(() => null),
    ]);
    if (!profile) throw notFound();
    return { profile, pieces };
  },
  pendingComponent: () => (
    <main>
      <p>Loading profile…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">This profile could not be loaded. Please try again.</p>
    </main>
  ),
  notFoundComponent: () => (
    <main>
      <h1>Profile not found</h1>
      <p>
        It may not be published yet. <Link to="/artisans">See all artisans</Link>
      </p>
    </main>
  ),
  component: ArtisanPage,
});

function ArtisanPage() {
  const { profile, pieces } = Route.useLoaderData();
  return (
    <main>
      <p className="breadcrumb">
        <Link to="/artisans">← All artisans</Link>
      </p>
      <ProfileArticle profile={profile} />
      {pieces && pieces.products.length > 0 && (
        <section className="more-from" aria-labelledby="pieces-heading">
          <h2 id="pieces-heading">
            Pieces by <span lang={profile.locale}>{profile.displayName}</span>
          </h2>
          <div className="entries entries-compact">
            {pieces.products.map((p) => (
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
          {pieces.hasMore && (
            <p>
              <Link to="/products" search={{}}>
                See the whole catalog →
              </Link>
            </p>
          )}
        </section>
      )}
    </main>
  );
}
