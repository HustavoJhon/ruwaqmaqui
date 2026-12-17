import { createFileRoute, Link } from "@tanstack/react-router";
import { craftTaxonomy } from "../lib/craft-taxonomy";

export const Route = createFileRoute("/crafts/")({
  loader: () => craftTaxonomy.listCrafts(),
  pendingComponent: () => <p>Loading crafts…</p>,
  errorComponent: () => <p role="alert">The crafts could not be loaded. Please try again.</p>,
  component: Crafts,
});

function Crafts() {
  const crafts = Route.useLoaderData();
  return (
    <main>
      <h1>Crafts</h1>
      <p>The traditional crafts artisans can use to describe their work.</p>
      {crafts.length === 0 ? (
        <p>No crafts have been published yet.</p>
      ) : (
        <ul className="term-list">
          {crafts.map((craft) => (
            <li key={craft.id} lang={craft.locale}>
              <Link to="/crafts/$craftId" params={{ craftId: craft.id }}>
                {craft.name}
              </Link>
              {craft.description && <p>{craft.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
