// Formulario para crear y editar un producto. Valida al momento con los mismos límites que el servidor y
// muestra por campo los errores que este devuelva. Las técnicas dependen del oficio elegido; el precio se
// escribe como texto ("120.50") y viaja en unidades menores de la moneda elegida.
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { OwnerProductView, ProductContent, ProductResult } from "../lib/catalog";
import {
  type CategoryTermView,
  craftTaxonomy,
  type CraftTermView,
  type MaterialTermView,
  type RegionTermView,
  type TechniqueTermView,
} from "../lib/craft-taxonomy";
import { LOCALE_NAMES } from "../lib/profile-form";
import {
  AVAILABILITY_COPY,
  AVAILABILITIES,
  CURRENCY_CODES,
  CURRENCY_NAMES,
  FIELD_LABELS,
  issuesToErrors,
  missingMessages,
  priceToInput,
  PRODUCT_LIMITS as L,
  PRODUCT_LOCALES,
  type ProductErrors,
  readProductForm,
  validateProduct,
} from "../lib/product-form";
import { Field } from "./Field";
import { Choices, describedBy, FieldShell, fieldId } from "./FormParts";

export interface ProductFormProps {
  initial: ProductContent;
  categories: CategoryTermView[];
  crafts: CraftTermView[];
  materials: MaterialTermView[];
  regions: RegionTermView[];
  /** Técnicas del oficio inicial (cargadas por la ruta). */
  techniques: TechniqueTermView[];
  submitLabel: string;
  pendingLabel: string;
  onSave(content: ProductContent): Promise<ProductResult>;
  onSaved(product: OwnerProductView): void;
  onDirtyChange?(dirty: boolean): void;
}

const FAILURE_MESSAGES = {
  not_found: "This piece could not be found. Reload the page and try again.",
  profile_required: "Create your artisan profile before adding pieces.",
  signed_out: "Your session has ended. Sign in again to keep editing.",
  unavailable: "The piece could not be saved. Check your connection and try again.",
  state: "The piece could not be saved. Reload the page and try again.",
  too_large: "The piece is too long to save. Shorten the texts and try again.",
} as const;

export function ProductForm(props: ProductFormProps) {
  const initial = props.initial;
  const [craftId, setCraftId] = useState(initial.craftId ?? "");
  const [techniques, setTechniques] = useState<TechniqueTermView[]>(props.techniques);
  const [techniquesState, setTechniquesState] = useState<"ready" | "loading" | "error">("ready");
  const [availability, setAvailability] = useState(initial.availability);
  const [currency, setCurrency] = useState<string>(initial.price?.currency ?? "PEN");
  const [description, setDescription] = useState(initial.description);
  const [story, setStory] = useState(initial.story);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const cache = useRef(new Map<string, TechniqueTermView[]>());
  const formRef = useRef<HTMLFormElement>(null);

  if (initial.craftId && !cache.current.has(initial.craftId))
    cache.current.set(initial.craftId, props.techniques);

  useEffect(() => {
    if (!craftId) {
      setTechniques([]);
      setTechniquesState("ready");
      return;
    }
    const cached = cache.current.get(craftId);
    if (cached) {
      setTechniques(cached);
      setTechniquesState("ready");
      return;
    }
    let cancelled = false;
    setTechniquesState("loading");
    craftTaxonomy.getCraftWithTechniques(craftId).then(
      (result) => {
        if (cancelled) return;
        const list = result?.techniques ?? [];
        cache.current.set(craftId, list);
        setTechniques(list);
        setTechniquesState("ready");
      },
      () => {
        if (!cancelled) setTechniquesState("error");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [craftId]);

  function markDirty() {
    setSaved(false);
    props.onDirtyChange?.(true);
  }

  function focusFirstError(fieldErrors: ProductErrors) {
    const first = Object.keys(fieldErrors)[0];
    if (!first) return;
    const target = formRef.current?.querySelector<HTMLElement>(
      `#${fieldId(first)}, [name="${first}"]`,
    );
    target?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { content, price } = readProductForm(new FormData(event.currentTarget));
    const clientErrors = validateProduct(content, price);
    setErrors(clientErrors);
    setFormError(undefined);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstError(clientErrors);
      return;
    }
    setPending(true);
    const result = await props.onSave(content);
    setPending(false);
    if (result.ok) {
      setSaved(true);
      props.onDirtyChange?.(false);
      props.onSaved(result.product);
      return;
    }
    const failure = result.failure;
    if (failure.kind === "invalid") {
      const serverErrors = issuesToErrors(failure.issues);
      setErrors(serverErrors);
      focusFirstError(serverErrors);
    } else if (failure.kind === "incomplete") {
      setFormError(
        `A published piece must keep: ${missingMessages(failure.missing)
          .join(", ")
          .toLowerCase()}. Unpublish it first to save it incomplete.`,
      );
    } else {
      setFormError(FAILURE_MESSAGES[failure.kind]);
    }
  }

  const regionsByCountry = new Map<string, RegionTermView[]>();
  for (const region of props.regions)
    regionsByCountry.set(region.countryCode, [
      ...(regionsByCountry.get(region.countryCode) ?? []),
      region,
    ]);

  return (
    <form
      ref={formRef}
      className="form"
      onSubmit={onSubmit}
      onChange={markDirty}
      noValidate
      aria-label="Piece"
    >
      {formError && (
        <p role="alert" className="form-error">
          {formError}
        </p>
      )}

      <section className="form-section">
        <h2>The piece</h2>
        <p>What it is called and where it belongs in the catalog.</p>
        <Field
          name="name"
          label={FIELD_LABELS.name}
          defaultValue={initial.name}
          required
          maxLength={L.nameMax * 2}
          hint="The name you would use to tell someone about it."
          error={errors.name}
        />
        <div className="two-columns">
          <FieldShell
            name="categoryId"
            label={FIELD_LABELS.categoryId}
            hint="Required to publish."
            error={errors.categoryId}
          >
            <select
              id={fieldId("categoryId")}
              name="categoryId"
              defaultValue={initial.categoryId ?? ""}
              aria-invalid={errors.categoryId ? true : undefined}
              aria-describedby={describedBy("categoryId", true, errors.categoryId)}
            >
              <option value="">Choose a category…</option>
              {props.categories.map((c) => (
                <option key={c.id} value={c.id} lang={c.locale}>
                  {c.name}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell
            name="locale"
            label={FIELD_LABELS.locale}
            hint="The name and texts are shown in this language."
            error={errors.locale}
          >
            <select
              id={fieldId("locale")}
              name="locale"
              defaultValue={initial.locale}
              aria-describedby={describedBy("locale", true, errors.locale)}
            >
              {PRODUCT_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                  {LOCALE_NAMES[locale]}
                </option>
              ))}
            </select>
          </FieldShell>
        </div>
      </section>

      <section className="form-section">
        <h2>Its story</h2>
        <p>Describe the piece, then tell how and why it was made.</p>
        <FieldShell
          name="description"
          label={FIELD_LABELS.description}
          hint={`Size, use, finish. At least ${L.descriptionMin} characters to publish.`}
          counter={{ value: description, max: L.descriptionMax }}
          error={errors.description}
        >
          <textarea
            id={fieldId("description")}
            name="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy("description", true, errors.description)}
          />
        </FieldShell>
        <FieldShell
          name="story"
          label={`${FIELD_LABELS.story} (optional)`}
          hint="Who made it, what it means, how long it took. Leave a blank line between paragraphs."
          counter={{ value: story, max: L.storyMax }}
          error={errors.story}
        >
          <textarea
            id={fieldId("story")}
            name="story"
            rows={8}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            aria-invalid={errors.story ? true : undefined}
            aria-describedby={describedBy("story", true, errors.story)}
          />
        </FieldShell>
      </section>

      <section className="form-section">
        <h2>How it is made</h2>
        <p>Choose from the shared vocabulary so people can find the piece by its craft.</p>
        <FieldShell
          name="craftId"
          label={`${FIELD_LABELS.craftId} (optional)`}
          error={errors.craftId}
        >
          <select
            id={fieldId("craftId")}
            name="craftId"
            value={craftId}
            onChange={(e) => setCraftId(e.target.value)}
            aria-invalid={errors.craftId ? true : undefined}
            aria-describedby={describedBy("craftId", false, errors.craftId)}
          >
            <option value="">Choose a craft…</option>
            {props.crafts.map((craft) => (
              <option key={craft.id} value={craft.id} lang={craft.locale}>
                {craft.name}
              </option>
            ))}
          </select>
        </FieldShell>
        {!craftId ? (
          <p className="field-hint">Choose a craft to see its techniques.</p>
        ) : techniquesState === "loading" ? (
          <p className="field-hint">Loading techniques…</p>
        ) : techniquesState === "error" ? (
          <p className="field-error" role="alert">
            The techniques could not be loaded. Choose the craft again to retry.
          </p>
        ) : techniques.length === 0 ? (
          <p className="field-hint">No techniques have been listed for this craft yet.</p>
        ) : (
          <Choices
            key={craftId}
            name="techniqueIds"
            legend={`${FIELD_LABELS.techniqueIds} (optional)`}
            hint={`Choose up to ${L.techniquesMax}.`}
            options={techniques}
            selected={craftId === initial.craftId ? initial.techniqueIds : []}
            error={errors.techniqueIds}
          />
        )}
        <Choices
          name="materialIds"
          legend={`${FIELD_LABELS.materialIds} (optional)`}
          hint={`Choose up to ${L.materialsMax}.`}
          options={props.materials}
          selected={initial.materialIds}
          error={errors.materialIds}
        />
      </section>

      <section className="form-section">
        <h2>Where it comes from</h2>
        <p>Its origin, which may differ from where you live today.</p>
        <FieldShell
          name="regionId"
          label={`${FIELD_LABELS.regionId} (optional)`}
          error={errors.regionId}
        >
          <select
            id={fieldId("regionId")}
            name="regionId"
            defaultValue={initial.regionId ?? ""}
            aria-invalid={errors.regionId ? true : undefined}
            aria-describedby={describedBy("regionId", false, errors.regionId)}
          >
            <option value="">Choose a region…</option>
            {[...regionsByCountry].map(([country, regions]) => (
              <optgroup key={country} label={country === "PE" ? "Peru" : country}>
                {regions.map((region) => (
                  <option key={region.id} value={region.id} lang={region.locale}>
                    {region.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </FieldShell>
        <div className="two-columns">
          <Field
            name="locality"
            label={`${FIELD_LABELS.locality} (optional)`}
            defaultValue={initial.locality}
            maxLength={L.localityMax * 2}
            error={errors.locality}
          />
          <Field
            name="community"
            label={`${FIELD_LABELS.community} (optional)`}
            defaultValue={initial.community}
            maxLength={L.communityMax * 2}
            error={errors.community}
          />
        </div>
      </section>

      <section className="form-section">
        <h2>Price and availability</h2>
        <p>
          Set the price in the currency you work with. Buyers will see it in this currency; the
          currency they pay in is settled at checkout.
        </p>
        <div className="price-row">
          <FieldShell name="priceCurrency" label="Currency">
            <select
              id={fieldId("priceCurrency")}
              name="priceCurrency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCY_CODES.map((code) => (
                <option key={code} value={code}>
                  {code} · {CURRENCY_NAMES[code]}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell
            name="priceAmount"
            label={FIELD_LABELS.price}
            hint={
              currency === "JPY" || currency === "CLP"
                ? "Whole numbers only, like 4500."
                : "Like 120 or 120.50. Required to publish."
            }
            error={errors.price}
          >
            <input
              id={fieldId("priceAmount")}
              name="priceAmount"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={priceToInput(initial.price)}
              aria-invalid={errors.price ? true : undefined}
              aria-describedby={describedBy("priceAmount", true, errors.price)}
            />
          </FieldShell>
        </div>

        <fieldset className="fieldset">
          <legend>{FIELD_LABELS.availability}</legend>
          <div className="availability-options">
            {AVAILABILITIES.map((mode) => (
              <label key={mode} className="availability-option">
                <input
                  type="radio"
                  name="availability"
                  value={mode}
                  checked={availability === mode}
                  onChange={() => setAvailability(mode)}
                />
                <span>
                  <strong>{AVAILABILITY_COPY[mode].label}</strong>
                  <small>{AVAILABILITY_COPY[mode].hint}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {availability === "ready_to_ship" ? (
          <Field
            name="stock"
            label={FIELD_LABELS.stock}
            type="number"
            min={0}
            max={L.stockMax}
            step={1}
            inputMode="numeric"
            defaultValue={initial.stock ?? ""}
            hint="At least one to publish. Set it to 0 when they sell out."
            error={errors.stock}
          />
        ) : (
          <fieldset className="fieldset" aria-describedby="lead-time-hint">
            <legend>{FIELD_LABELS.leadTime}</legend>
            <small id="lead-time-hint" className="field-hint">
              In days, from the order until it is ready to ship. Use the same number twice for an
              exact time.
            </small>
            <div className="two-columns">
              <Field
                name="leadTimeMinDays"
                label="From (days)"
                type="number"
                min={L.leadTimeMinDays}
                max={L.leadTimeMaxDays}
                step={1}
                inputMode="numeric"
                defaultValue={initial.leadTimeMinDays ?? ""}
                error={errors.leadTime}
              />
              <Field
                name="leadTimeMaxDays"
                label="To (days)"
                type="number"
                min={L.leadTimeMinDays}
                max={L.leadTimeMaxDays}
                step={1}
                inputMode="numeric"
                defaultValue={initial.leadTimeMaxDays ?? ""}
              />
            </div>
          </fieldset>
        )}
      </section>

      <div className="form-footer">
        <button type="submit" disabled={pending}>
          {pending ? props.pendingLabel : props.submitLabel}
        </button>
        {saved && (
          <span className="form-success" role="status">
            Saved.
          </span>
        )}
      </div>
    </form>
  );
}
