import { createFileRoute, Link } from "@tanstack/react-router";
import { originLine } from "../components/ProfileArticle";
import { artisanProfiles } from "../lib/artisan-profiles";

export const Route = createFileRoute("/artisans/")({
  loader: () => artisanProfiles.listPublic(),
  pendingComponent: () => (
    <main>
      <p>Loading artisans…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">The artisans could not be loaded. Please try again.</p>
    </main>
  ),
  component: Artisans,
});

function Artisans() {
  const profiles = Route.useLoaderData();
  return (
    <main>
      <p className="eyebrow">Directory</p>
      <h1>Artisans</h1>
      <p className="lede">The makers behind the work, in their own words.</p>
      {profiles.length === 0 ? (
        <div className="empty-state">
          <p>No artisan profiles have been published yet.</p>
          <p>
            Are you an artisan? <Link to="/register">Start your profile</Link>.
          </p>
        </div>
      ) : (
        <ul className="cards">
          {profiles.map((p) => (
            <li key={p.id}>
              <Link to="/artisans/$profileId" params={{ profileId: p.id }} className="card">
                {p.craft && (
                  <p className="eyebrow" lang={p.craft.locale}>
                    {p.craft.name}
                  </p>
                )}
                <h2 lang={p.locale}>{p.displayName}</h2>
                {p.workshopName && <p lang={p.locale}>{p.workshopName}</p>}
                {originLine(p) && <p>{originLine(p)}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
