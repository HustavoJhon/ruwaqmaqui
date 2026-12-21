// Una pieza en el catálogo: la foto primero, luego el nombre, quién la hizo y de dónde viene. Sin botones de
// carrito ni insignias de oferta: la autoría y el origen son la información.
import type { ReactNode } from "react";
import type { ProductCardView } from "../lib/catalog";
import { availabilityText, formatPrice } from "../lib/product-form";
import { originLine } from "./ProfileArticle";

export interface ProductEntryProps {
  product: ProductCardView;
  /** Enlace al detalle; recibe el contenido de la pieza. */
  link(children: ReactNode): ReactNode;
  /** Oculta la línea del artesano (en su propia página ya se sabe quién es). */
  hideArtisan?: boolean;
}

export function ProductEntry({ product, link, hideArtisan }: ProductEntryProps) {
  const origin = originLine(product);
  return (
    <article className="entry">
      {link(
        <>
          <div className="entry-photo">
            {product.image ? (
              <img
                src={product.image.url}
                alt={product.image.altText || product.name}
                width={product.image.width}
                height={product.image.height}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <span className="entry-photo-empty">No photo</span>
            )}
          </div>
          <h2 className="entry-name" lang={product.locale}>
            {product.name}
          </h2>
        </>,
      )}
      {!hideArtisan && (
        <p className="entry-maker">
          by <span lang={product.artisan.locale}>{product.artisan.displayName}</span>
        </p>
      )}
      <p className="entry-meta">
        {[product.craft?.name ?? product.category?.name, origin].filter(Boolean).join(" · ")}
      </p>
      <p className="entry-footer">
        {product.price && <span className="entry-price">{formatPrice(product.price)}</span>}
        <span className="entry-availability" data-in-stock={product.inStock}>
          {availabilityText({ ...product, stock: product.inStock ? null : 0 })}
        </span>
      </p>
    </article>
  );
}
