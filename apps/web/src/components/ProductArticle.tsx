// Presentación editorial de un producto: la usan la ficha pública y la vista previa del artesano. La fotografía
// manda; al lado, quién lo hizo, de dónde viene y cómo se hizo. Los textos del artesano llevan su idioma (lang).
// Sin botón de compra: commerce todavía no existe, y no se simula.
import { type ReactNode, useState } from "react";
import type { ArtisanCard, ProductDisplay } from "../lib/catalog";
import { availabilityText, CURRENCY_NAMES, formatPrice, paragraphs } from "../lib/product-form";
import { originLine } from "./ProfileArticle";

export type ArtisanLine = Omit<ArtisanCard, "id">;

export function Gallery({ images, name }: { images: ProductDisplay["images"]; name: string }) {
  const [index, setIndex] = useState(0);
  const current = images[Math.min(index, images.length - 1)];
  if (!current)
    return (
      <div className="gallery gallery-empty" role="img" aria-label="No photos yet">
        <span>No photos yet</span>
      </div>
    );
  return (
    <div className="gallery">
      <figure className="gallery-main">
        <img
          src={current.url}
          alt={current.altText || name}
          width={current.width}
          height={current.height}
          // La primera foto es lo primero que se ve: sin carga diferida.
          loading={index === 0 ? "eager" : "lazy"}
          decoding="async"
        />
        {current.altText && <figcaption>{current.altText}</figcaption>}
      </figure>
      {images.length > 1 && (
        <ul className="gallery-thumbs" aria-label="Photos">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                aria-label={`Show photo ${i + 1} of ${images.length}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
              >
                <img
                  src={image.url}
                  alt=""
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface ProductArticleProps {
  product: ProductDisplay;
  artisan: ArtisanLine;
  /** Envuelve el nombre del artesano en un enlace a su perfil (la ruta lo decide). */
  linkArtisan?(children: ReactNode): ReactNode;
}

export function ProductArticle({ product, artisan, linkArtisan = (c) => c }: ProductArticleProps) {
  const story = paragraphs(product.story);
  const description = paragraphs(product.description);
  const origin = originLine(product);
  const artisanOrigin = originLine(artisan);
  const eyebrow = [product.category?.name, product.craft?.name].filter(Boolean).join(" · ");

  return (
    <article className="product">
      <Gallery images={product.images} name={product.name} />

      <header className="product-header">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 lang={product.locale}>{product.name}</h1>
        <p className="product-maker">
          Made by{" "}
          <span lang={artisan.locale} className="product-maker-name">
            {linkArtisan(artisan.displayName)}
          </span>
          {artisan.workshopName && (
            <>
              , <span lang={artisan.locale}>{artisan.workshopName}</span>
            </>
          )}
          {origin && <> · {origin}</>}
        </p>

        <div className="product-price">
          {product.price ? (
            <>
              <p className="price">{formatPrice(product.price)}</p>
              <p className="price-note">
                Price set by the artisan in {CURRENCY_NAMES[product.price.currency]} (
                {product.price.currency}
                ). The currency you pay in is confirmed at checkout.
              </p>
            </>
          ) : (
            <p className="price-note">No price yet.</p>
          )}
          <p className="availability" data-availability={product.availability}>
            {availabilityText(product)}
          </p>
        </div>

        {description.length > 0 ? (
          <div className="product-description" lang={product.locale}>
            {description.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ) : (
          <p className="empty">No description yet.</p>
        )}
      </header>

      <section className="product-story" aria-labelledby="product-story-heading">
        <h2 id="product-story-heading">The story behind it</h2>
        {story.length > 0 ? (
          <div lang={product.locale}>
            {story.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ) : (
          <p className="empty">The artisan hasn't told this piece's story yet.</p>
        )}
      </section>

      <aside className="product-facts" aria-label="How it was made">
        {product.techniques.length > 0 && (
          <section>
            <h2>Techniques</h2>
            <ul className="tags">
              {product.techniques.map((t) => (
                <li key={t.id} lang={t.locale}>
                  {t.name}
                </li>
              ))}
            </ul>
          </section>
        )}
        {product.materials.length > 0 && (
          <section>
            <h2>Materials</h2>
            <ul className="tags">
              {product.materials.map((m) => (
                <li key={m.id} lang={m.locale}>
                  {m.name}
                </li>
              ))}
            </ul>
          </section>
        )}
        {(origin || product.community) && (
          <section>
            <h2>Origin</h2>
            {origin && <p>{origin}</p>}
            {product.community && <p lang={product.locale}>{product.community}</p>}
          </section>
        )}
        <section className="maker-card">
          <h2>The maker</h2>
          <p className="maker-name" lang={artisan.locale}>
            {linkArtisan(artisan.displayName)}
          </p>
          {artisan.workshopName && <p lang={artisan.locale}>{artisan.workshopName}</p>}
          <p className="muted">
            {[artisan.craft?.name, artisanOrigin].filter(Boolean).join(" · ")}
          </p>
        </section>
      </aside>
    </article>
  );
}
