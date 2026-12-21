// Fotos de un producto: subir, describir (texto alternativo), ordenar y quitar. Cada acción se guarda al
// momento. La primera foto es la principal en el catálogo. El servidor comprueba el tipo real del archivo y
// sus dimensiones; aquí solo se adelantan los rechazos evidentes (tipo y tamaño).
import { type ChangeEvent, useState } from "react";
import { catalog, type OwnerProductView, type ProductResult } from "../lib/catalog";
import { issueMessage, PRODUCT_LIMITS as L } from "../lib/product-form";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

const FAILURES = {
  not_found: "This piece could not be found. Reload the page.",
  profile_required: "Create your artisan profile first.",
  signed_out: "Your session has ended. Sign in again.",
  unavailable: "That didn't work. Check your connection and try again.",
  state: "That didn't work. Reload the page and try again.",
  too_large: `Photos can be up to ${L.imageBytesMax / 1024 / 1024} MB.`,
} as const;

function failureText(result: Extract<ProductResult, { ok: false }>): string {
  const f = result.failure;
  if (f.kind === "invalid") return f.issues.map(issueMessage).join(" ");
  if (f.kind === "incomplete")
    return "A published piece needs at least one photo. Add another photo first, or unpublish the piece.";
  return FAILURES[f.kind];
}

export function GalleryEditor(props: {
  product: OwnerProductView;
  onChange(product: OwnerProductView): void;
}) {
  const { product } = props;
  const images = product.display.images;
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string }>();
  const [alts, setAlts] = useState<Record<string, string>>({});
  const room = L.imagesMax - images.length;

  async function apply(action: () => Promise<ProductResult>, ok?: string) {
    setBusy(true);
    setMessage(undefined);
    const result = await action();
    setBusy(false);
    if (result.ok) {
      props.onChange(result.product);
      if (ok) setMessage({ kind: "ok", text: ok });
      return true;
    }
    setMessage({ kind: "error", text: failureText(result) });
    return false;
  }

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    input.value = "";
    if (files.length === 0) return;
    if (files.length > room) {
      setMessage({
        kind: "error",
        text: `You can add ${room} more ${room === 1 ? "photo" : "photos"} (up to ${L.imagesMax}).`,
      });
      return;
    }
    for (const file of files) {
      if (!ACCEPTED.includes(file.type)) {
        setMessage({ kind: "error", text: `${file.name}: upload a JPEG, PNG or WebP photo.` });
        return;
      }
      if (file.size > L.imageBytesMax) {
        setMessage({ kind: "error", text: `${file.name}: ${FAILURES.too_large}` });
        return;
      }
    }
    setBusy(true);
    setMessage(undefined);
    let latest: OwnerProductView | null = null;
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      const result = await catalog.uploadImage(product.id, file, "");
      if (!result.ok) {
        setMessage({ kind: "error", text: `${file.name}: ${failureText(result)}` });
        break;
      }
      latest = result.product;
      props.onChange(result.product);
    }
    setProgress(undefined);
    setBusy(false);
    if (latest)
      setMessage({
        kind: "ok",
        text: "Photo added. Describe it below for people who can't see it.",
      });
  }

  const move = (from: number, to: number) => {
    const ids = images.map((i) => i.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved!);
    return apply(() => catalog.reorderImages(product.id, ids));
  };

  return (
    <section className="gallery-editor" aria-labelledby="photos-heading">
      <div className="gallery-editor-header">
        <div>
          <h2 id="photos-heading">Photos</h2>
          <p className="muted">
            The first photo leads in the catalog. Natural light and a plain background show the work
            best. JPEG, PNG or WebP, up to {L.imageBytesMax / 1024 / 1024} MB, at least{" "}
            {L.imageSideMin} pixels on each side.
          </p>
        </div>
        <label className={`button upload-button${busy || room === 0 ? " is-disabled" : ""}`}>
          {progress ?? (images.length === 0 ? "Add photos" : "Add more photos")}
          <input
            type="file"
            accept={ACCEPTED.join(",")}
            multiple
            onChange={onFiles}
            disabled={busy || room === 0}
            className="visually-hidden"
            aria-label="Add photos"
          />
        </label>
      </div>

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={message.kind === "error" ? "form-error" : "form-success"}
        >
          {message.text}
        </p>
      )}

      {images.length === 0 ? (
        <p className="empty">No photos yet. A piece needs at least one photo to be published.</p>
      ) : (
        <ol className="photo-list">
          {images.map((image, i) => {
            const alt = alts[image.id] ?? image.altText;
            const changed = alt !== image.altText;
            return (
              <li key={image.id} className="photo-item">
                <img src={image.url} alt="" width={image.width} height={image.height} />
                <div className="photo-item-body">
                  <p className="photo-item-label">
                    {i === 0 ? "Main photo" : `Photo ${i + 1}`}
                    <span className="muted">
                      {" "}
                      · {image.width}×{image.height}
                    </span>
                  </p>
                  <form
                    className="photo-alt"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void apply(
                        () => catalog.updateImageAlt(product.id, image.id, alt),
                        "Description saved.",
                      ).then((ok) => {
                        if (ok) setAlts(({ [image.id]: _, ...rest }) => rest);
                      });
                    }}
                  >
                    <label htmlFor={`alt-${image.id}`}>Describe this photo</label>
                    <div className="photo-alt-row">
                      <input
                        id={`alt-${image.id}`}
                        value={alt}
                        maxLength={L.altTextMax * 2}
                        placeholder="For example: the jar seen from above, showing the glaze"
                        onChange={(e) =>
                          setAlts((prev) => ({ ...prev, [image.id]: e.target.value }))
                        }
                      />
                      <button
                        type="submit"
                        className="button button-secondary"
                        disabled={busy || !changed}
                      >
                        Save
                      </button>
                    </div>
                  </form>
                  <div className="photo-actions">
                    <button
                      type="button"
                      className="link-button"
                      disabled={busy || i === 0}
                      onClick={() => move(i, i - 1)}
                      aria-label={`Move photo ${i + 1} earlier`}
                    >
                      ↑ Earlier
                    </button>
                    <button
                      type="button"
                      className="link-button"
                      disabled={busy || i === images.length - 1}
                      onClick={() => move(i, i + 1)}
                      aria-label={`Move photo ${i + 1} later`}
                    >
                      ↓ Later
                    </button>
                    {i !== 0 && (
                      <button
                        type="button"
                        className="link-button"
                        disabled={busy}
                        onClick={() => move(i, 0)}
                      >
                        Make main photo
                      </button>
                    )}
                    <button
                      type="button"
                      className="link-button danger"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("Remove this photo? This can't be undone."))
                          void apply(
                            () => catalog.removeImage(product.id, image.id),
                            "Photo removed.",
                          );
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
