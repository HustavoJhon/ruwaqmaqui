import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { ProductEntry } from "../components/ProductEntry";
import { catalog } from "../lib/catalog";
import { craftTaxonomy } from "../lib/craft-taxonomy";
import { AVAILABILITY_COPY, AVAILABILITIES, type Availability } from "../lib/product-form";

export interface CatalogSearch {
  q?: string;
  category?: string;
  craft?: string;
  technique?: string;
  material?: string;
  region?: string;
  availability?: Availability;
  page?: number;
}

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, 200) : undefined;

/** Los filtros viven en la URL: se pueden compartir y el botón Atrás los recupera. */
export function validateCatalogSearch(search: Record<string, unknown>): CatalogSearch {
  const page = Number(search.page);
  const availability = text(search.availability);
  return {
    q: text(search.q),
    category: text(search.category),
    craft: text(search.craft),
    // Una técnica solo tiene sentido dentro de su oficio.
    technique: text(search.craft) ? text(search.technique) : undefined,
    material: text(search.material),
    region: text(search.region),
    availability: AVAILABILITIES.includes(availability as Availability)
      ? (availability as Availability)
      : undefined,
    page: Number.isInteger(page) && page > 1 ? page : undefined,
  };
}

export const Route = createFileRoute("/products/")({
  validateSearch: validateCatalogSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [result, categories, crafts, materials, regions, craft] = await Promise.all([
      catalog.search({
        q: deps.q,
        categoryId: deps.category,
        craftId: deps.craft,
        techniqueId: deps.technique,
        materialId: deps.material,
        regionId: deps.region,
        availability: deps.availability,
        page: deps.page,
      }),
      craftTaxonomy.listCategories(),
      craftTaxonomy.listCrafts(),
      craftTaxonomy.listMaterials(),
      craftTaxonomy.listRegions(),
      deps.craft ? craftTaxonomy.getCraftWithTechniques(deps.craft) : Promise.resolve(null),
    ]);
    return { result, categories, crafts, materials, regions, techniques: craft?.techniques ?? [] };
  },
  pendingComponent: () => (
    <main>
      <p>Loading the catalog…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">The catalog could not be loaded. Please try again.</p>
    </main>
  ),
  component: Catalog,
});

function Catalog() {
  const { result, categories, crafts, materials, regions, techniques } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [query, setQuery] = useState(search.q ?? "");
  const filtered = Object.entries(search).some(([key, value]) => key !== "page" && value);
  const { products, page, hasMore } = result;

  // Si la URL cambia (Atrás, un enlace compartido), el cuadro de búsqueda la sigue.
  useEffect(() => setQuery(search.q ?? ""), [search.q]);

  const setFilter = (key: keyof CatalogSearch, value: string) =>
    navigate({
      search: (prev) => ({
        ...prev,
        [key]: value || undefined,
        ...(key === "craft" ? { technique: undefined } : {}),
        page: undefined,
      }),
    });

  function onSearch(event: FormEvent) {
    event.preventDefault();
    void navigate({
      search: (prev) => ({ ...prev, q: query.trim() || undefined, page: undefined }),
    });
  }

  const select = (
    key: keyof CatalogSearch,
    label: string,
    all: string,
    options: { id: string; name: string; locale?: string }[],
  ) => (
    <div className="field">
      <label htmlFor={`filter-${key}`}>{label}</label>
      <select
        id={`filter-${key}`}
        value={(search[key] as string | undefined) ?? ""}
        onChange={(e) => setFilter(key, e.target.value)}
      >
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id} lang={o.locale}>
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <main>
      <p className="eyebrow">Catalog</p>
      <h1>Pieces and their makers</h1>
      <p className="lede">
        Every piece is listed by the artisan who made it, with where it comes from and how it was
        made.
      </p>

      <form className="catalog-search" role="search" aria-label="Search pieces" onSubmit={onSearch}>
        <label htmlFor="catalog-q" className="visually-hidden">
          Search by name or description
        </label>
        <input
          id="catalog-q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or description, like “alpaca” or “jarra”"
          maxLength={200}
        />
        <button type="submit" className="button">
          Search
        </button>
      </form>

      <form
        className="filters catalog-filters"
        aria-label="Filter pieces"
        onSubmit={(e) => e.preventDefault()}
      >
        {select("category", "Category", "All categories", categories)}
        {select("craft", "Craft", "All crafts", crafts)}
        {search.craft &&
          techniques.length > 0 &&
          select("technique", "Technique", "All techniques", techniques)}
        {select("material", "Material", "All materials", materials)}
        {select("region", "Region", "All regions", regions)}
        {select(
          "availability",
          "Availability",
          "Any availability",
          AVAILABILITIES.map((a) => ({ id: a, name: AVAILABILITY_COPY[a].label })),
        )}
        {filtered && (
          <Link to="/products" search={{}} className="link-button">
            Clear all
          </Link>
        )}
      </form>

      <p className="muted" role="status">
        {products.length === 0
          ? filtered
            ? "No pieces match."
            : "No pieces yet."
          : `${page > 1 ? `Page ${page}: ` : ""}${products.length === 1 ? "1 piece" : `${products.length} pieces`}${
              filtered ? " match." : "."
            }`}
      </p>

      {products.length === 0 ? (
        <div className="empty-state">
          {filtered ? (
            <p>
              Nothing matches these filters yet.{" "}
              <Link to="/products" search={{}}>
                See every piece
              </Link>
            </p>
          ) : (
            <>
              <p>No pieces have been published yet.</p>
              <p>
                Are you an artisan? <Link to="/profile/products">Add your first piece</Link>.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="entries" data-page={page}>
          {products.map((p) => (
            <ProductEntry
              key={p.id}
              product={p}
              link={(children) => (
                <Link to="/products/$productId" params={{ productId: p.id }} className="entry-link">
                  {children}
                </Link>
              )}
            />
          ))}
        </div>
      )}

      {(page > 1 || hasMore) && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? (
            <Link
              to="/products"
              search={(prev: CatalogSearch) => ({
                ...prev,
                page: page - 1 > 1 ? page - 1 : undefined,
              })}
              rel="prev"
            >
              ← Previous page
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link
              to="/products"
              search={(prev: CatalogSearch) => ({ ...prev, page: page + 1 })}
              rel="next"
            >
              Next page →
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}
