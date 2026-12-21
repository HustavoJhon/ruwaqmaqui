import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { craftTaxonomy } from "../lib/craft-taxonomy";

export const Route = createFileRoute("/crafts/$craftId")({
  loader: async ({ params }) => {
    const result = await craftTaxonomy.getCraftWithTechniques(params.craftId);
    if (!result) throw notFound();
    return result;
  },
  pendingComponent: () => <p>Loading craft…</p>,
  errorComponent: () => <p role="alert">This craft could not be loaded. Please try again.</p>,
  notFoundComponent: () => (
    <main>
      <h1>Craft not found</h1>
      <p>
        It may have been retired from the list. <Link to="/crafts">See all crafts</Link>
      </p>
    </main>
  ),
  component: CraftDetail,
});

function CraftDetail() {
  const { craft, techniques } = Route.useLoaderData();
  return (
    <main>
      <p>
        <Link to="/crafts">← All crafts</Link>
      </p>
      <h1 lang={craft.locale}>{craft.name}</h1>
      {craft.description && <p lang={craft.locale}>{craft.description}</p>}
      <p>
        <Link to="/artisans" search={{ craft: craft.id }}>
          Meet artisans who practise this craft →
        </Link>
      </p>
      <p>
        <Link to="/products" search={{ craft: craft.id }}>
          See pieces made with this craft →
        </Link>
      </p>
      <h2>Techniques</h2>
      {techniques.length === 0 ? (
        <p>No techniques have been listed for this craft yet.</p>
      ) : (
        <ul className="term-list">
          {techniques.map((technique) => (
            <li key={technique.id} lang={technique.locale}>
              <strong>{technique.name}</strong>
              {technique.description && <p>{technique.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
