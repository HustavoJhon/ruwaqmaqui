import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { originLine } from "../components/ProfileArticle";
import { artisanProfiles } from "../lib/artisan-profiles";
import { craftTaxonomy } from "../lib/craft-taxonomy";

interface DirectorySearch {
  craft?: string;
  region?: string;
}

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

export const Route = createFileRoute("/artisans/")({
  // Los filtros viven en la URL: se pueden compartir y el botón Atrás los recupera.
  validateSearch: (search: Record<string, unknown>): DirectorySearch => ({
    craft: text(search.craft),
    region: text(search.region),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [profiles, crafts, regions] = await Promise.all([
      artisanProfiles.listPublic({ craftId: deps.craft, regionId: deps.region }),
      craftTaxonomy.listCrafts(),
      craftTaxonomy.listRegions(),
    ]);
    return { profiles, crafts, regions };
  },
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
  const { profiles, crafts, regions } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const filtered = Boolean(search.craft || search.region);

  const setFilter = (key: keyof DirectorySearch, value: string) =>
    navigate({ search: (prev) => ({ ...prev, [key]: value || undefined }) });

  return (
    <main>
      <p className="eyebrow">Directory</p>
      <h1>Artisans</h1>
      <p className="lede">The makers behind the work, in their own words.</p>

      <form
        className="filters"
        role="search"
        aria-label="Filter artisans"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="field">
          <label htmlFor="filter-craft">Craft</label>
          <select
            id="filter-craft"
            value={search.craft ?? ""}
            onChange={(e) => setFilter("craft", e.target.value)}
          >
            <option value="">All crafts</option>
            {crafts.map((craft) => (
              <option key={craft.id} value={craft.id} lang={craft.locale}>
                {craft.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-region">Region</label>
          <select
            id="filter-region"
            value={search.region ?? ""}
            onChange={(e) => setFilter("region", e.target.value)}
          >
            <option value="">All regions</option>
            {regions.map((region) => (
              <option key={region.id} value={region.id} lang={region.locale}>
                {region.name}
              </option>
            ))}
          </select>
        </div>
        {filtered && (
          <Link to="/artisans" search={{}} className="link-button">
            Clear filters
          </Link>
        )}
      </form>

      <p className="muted" role="status">
        {profiles.length === 1 ? "1 artisan" : `${profiles.length} artisans`}
        {filtered ? " match these filters." : " published."}
      </p>

      {profiles.length === 0 ? (
        <div className="empty-state">
          {filtered ? (
            <p>
              No published artisans match these filters yet.{" "}
              <Link to="/artisans" search={{}}>
                See all artisans
              </Link>
            </p>
          ) : (
            <>
              <p>No artisan profiles have been published yet.</p>
              <p>
                Are you an artisan? <Link to="/profile">Start your profile</Link>.
              </p>
            </>
          )}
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
