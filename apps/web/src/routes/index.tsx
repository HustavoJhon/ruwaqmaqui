import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductEntry } from "../components/ProductEntry";
import { catalog } from "../lib/catalog";
import { useSessionUser } from "../lib/session";

export const Route = createFileRoute("/")({
  // Las últimas piezas publicadas; si el catálogo falla, la portada se muestra igual.
  loader: async () => ({
    latest: await catalog.search().then(
      (r) => r.products.slice(0, 4),
      () => [],
    ),
  }),
  component: Home,
});

function Home() {
  const user = useSessionUser();
  const { latest } = Route.useLoaderData();
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Handmade in the Andes</p>
        <h1>The people and stories behind every craft.</h1>
        <p className="lede">
          Ruwaqmaqui is a home for artisans: a place to tell who you are, where your work comes from
          and how it is made, in your own words.
        </p>
        <div className="actions">
          <Link to="/products" className="button">
            Browse the pieces
          </Link>
          <Link to="/artisans" className="button button-secondary">
            Meet the artisans
          </Link>
          {user ? (
            <Link to="/profile" className="button button-secondary">
              Your artisan profile
            </Link>
          ) : (
            <Link to="/register" className="button button-secondary">
              Create your artisan profile
            </Link>
          )}
        </div>
      </section>
      {latest.length > 0 && (
        <section className="latest" aria-labelledby="latest-heading">
          <div className="section-heading">
            <h2 id="latest-heading">Recently added</h2>
            <Link to="/products">See all pieces →</Link>
          </div>
          <div className="entries entries-compact">
            {latest.map((p) => (
              <ProductEntry
                key={p.id}
                product={p}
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
        </section>
      )}
      <section className="features" aria-label="How it works">
        <div>
          <h2>Your story first</h2>
          <p>Write your biography and the history of your craft in the language you work in.</p>
        </div>
        <div>
          <h2>Rooted in place</h2>
          <p>Show your region, town and community, and the techniques and materials you use.</p>
        </div>
        <div>
          <h2>Every piece signed</h2>
          <p>
            Each piece is listed by the artisan who made it, with its materials, techniques and
            origin.
          </p>
        </div>
      </section>
    </main>
  );
}
