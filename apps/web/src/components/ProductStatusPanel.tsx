// Estado de publicación de un producto y las acciones disponibles en cada estado.
import type { ReactNode } from "react";
import type { OwnerProductView } from "../lib/catalog";
import { missingMessages, STATUS_COPY } from "../lib/product-form";

export function ProductStatusBadge({ status }: { status: OwnerProductView["status"] }) {
  return <span className={`status status-${status}`}>{STATUS_COPY[status].label}</span>;
}

export interface ProductStatusPanelProps {
  product: OwnerProductView;
  dirty: boolean;
  busy: boolean;
  message?: { kind: "ok" | "error"; text: string };
  onPublish(): void;
  onUnpublish(): void;
  onArchive(): void;
  onRestore(): void;
  /** Enlaces a la vista previa y a la ficha pública (los pone la ruta). */
  links: ReactNode;
}

export function ProductStatusPanel(props: ProductStatusPanelProps) {
  const { product, dirty, busy, message } = props;
  const missing = missingMessages(
    product.artisanPublished
      ? product.missingForPublication
      : [...product.missingForPublication, "artisanProfile"],
  );
  const canPublish = product.status === "draft" && missing.length === 0 && !dirty && !busy;

  return (
    <section className="panel" aria-labelledby="status-heading">
      <h2 id="status-heading">Publication</h2>
      <ProductStatusBadge status={product.status} />
      <p className="muted">{STATUS_COPY[product.status].description}</p>

      {product.status === "draft" && missing.length > 0 && (
        <div>
          <p>To publish, add:</p>
          <ul>
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {dirty && product.status === "draft" && (
        <p className="muted">Save your changes before publishing.</p>
      )}

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={message.kind === "error" ? "form-error" : "form-success"}
        >
          {message.text}
        </p>
      )}

      <div className="actions">
        {product.status === "draft" && (
          <button type="button" className="button" onClick={props.onPublish} disabled={!canPublish}>
            Publish piece
          </button>
        )}
        {product.status === "published" && (
          <button
            type="button"
            className="button button-secondary"
            onClick={props.onUnpublish}
            disabled={busy}
          >
            Unpublish
          </button>
        )}
        {product.status !== "archived" ? (
          <button type="button" className="link-button" onClick={props.onArchive} disabled={busy}>
            Archive
          </button>
        ) : (
          <button
            type="button"
            className="button button-secondary"
            onClick={props.onRestore}
            disabled={busy}
          >
            Restore as draft
          </button>
        )}
      </div>
      {props.links}
    </section>
  );
}
