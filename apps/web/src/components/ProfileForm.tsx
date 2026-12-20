// Formulario para crear y editar el perfil de artesano. Valida al momento con los mismos límites que el
// servidor y muestra por campo los errores que este devuelva. Las técnicas dependen del oficio elegido: se
// cargan al cambiarlo.
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { OwnerProfileView, ProfileContent, ProfileResult } from "../lib/artisan-profiles";
import {
  craftTaxonomy,
  type CraftTermView,
  type MaterialTermView,
  type RegionTermView,
  type TechniqueTermView,
} from "../lib/craft-taxonomy";
import {
  charCount,
  FIELD_LABELS,
  issuesToErrors,
  LOCALE_NAMES,
  LOCALES,
  missingMessages,
  PROFILE_LIMITS as L,
  type ProfileErrors,
  readProfileForm,
  validateProfile,
} from "../lib/profile-form";
import { Field } from "./Field";

export interface ProfileFormProps {
  initial: ProfileContent | null;
  crafts: CraftTermView[];
  materials: MaterialTermView[];
  regions: RegionTermView[];
  /** Técnicas del oficio inicial (cargadas por la ruta). */
  techniques: TechniqueTermView[];
  submitLabel: string;
  pendingLabel: string;
  onSave(content: ProfileContent): Promise<ProfileResult>;
  onSaved(profile: OwnerProfileView): void;
  onDirtyChange(dirty: boolean): void;
}

const fieldId = (name: string) => `field-${name}`;

function describedBy(name: string, hint?: boolean, error?: string) {
  const ids = [hint && `${fieldId(name)}-hint`, error && `${fieldId(name)}-error`].filter(Boolean);
  return ids.join(" ") || undefined;
}

function FieldShell(props: {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  counter?: { value: string; max: number };
  children: ReactNode;
}) {
  const id = fieldId(props.name);
  const over = props.counter ? charCount(props.counter.value) > props.counter.max : false;
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      {props.children}
      {(props.hint || props.counter) && (
        <div className="field-meta">
          {props.hint ? (
            <small id={`${id}-hint`} className="field-hint">
              {props.hint}
            </small>
          ) : (
            <span />
          )}
          {props.counter && (
            <small className="counter" data-over={over} aria-live="polite">
              {charCount(props.counter.value)} / {props.counter.max}
            </small>
          )}
        </div>
      )}
      {props.error && (
        <small id={`${id}-error`} className="field-error">
          {props.error}
        </small>
      )}
    </div>
  );
}

function Choices(props: {
  name: "techniqueIds" | "materialIds";
  legend: string;
  hint: string;
  options: { id: string; name: string; locale: string }[];
  selected: string[];
  error?: string;
}) {
  const id = fieldId(props.name);
  return (
    <fieldset className="fieldset" aria-describedby={describedBy(props.name, true, props.error)}>
      <legend>{props.legend}</legend>
      <small id={`${id}-hint`} className="field-hint">
        {props.hint}
      </small>
      <div className="choices">
        {props.options.map((option) => (
          <label key={option.id} className="choice">
            <input
              type="checkbox"
              name={props.name}
              value={option.id}
              defaultChecked={props.selected.includes(option.id)}
            />
            <span lang={option.locale}>{option.name}</span>
          </label>
        ))}
      </div>
      {props.error && (
        <small id={`${id}-error`} className="field-error">
          {props.error}
        </small>
      )}
    </fieldset>
  );
}

const FAILURE_MESSAGES = {
  exists: "You already have an artisan profile. Reload the page to edit it.",
  not_found: "Your profile could not be found. Reload the page and try again.",
  signed_out: "Your session has ended. Sign in again to keep editing.",
  unavailable: "Your profile could not be saved. Check your connection and try again.",
  not_published: "Your profile could not be saved. Please try again.",
} as const;

export function ProfileForm(props: ProfileFormProps) {
  const initial = props.initial;
  const [craftId, setCraftId] = useState(initial?.craftId ?? "");
  const [techniques, setTechniques] = useState<TechniqueTermView[]>(props.techniques);
  const [techniquesState, setTechniquesState] = useState<"ready" | "loading" | "error">("ready");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [story, setStory] = useState(initial?.story ?? "");
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const cache = useRef(new Map<string, TechniqueTermView[]>());
  const formRef = useRef<HTMLFormElement>(null);

  if (initial?.craftId && !cache.current.has(initial.craftId))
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
      () => !cancelled && setTechniquesState("error"),
    );
    return () => {
      cancelled = true;
    };
  }, [craftId]);

  function markDirty() {
    setSaved(false);
    props.onDirtyChange(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = readProfileForm(new FormData(event.currentTarget));
    const fieldErrors = validateProfile(content);
    setErrors(fieldErrors);
    setFormError(undefined);
    setSaved(false);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstError(fieldErrors);
      return;
    }
    setPending(true);
    const result = await props.onSave(content);
    setPending(false);
    if (result.ok) {
      setSaved(true);
      props.onDirtyChange(false);
      props.onSaved(result.profile);
      return;
    }
    const failure = result.failure;
    if (failure.kind === "invalid") {
      const serverErrors = issuesToErrors(failure.issues);
      setErrors(serverErrors);
      focusFirstError(serverErrors);
    } else if (failure.kind === "incomplete") {
      setFormError(
        `A profile that is published or awaiting verification must keep: ${missingMessages(
          failure.missing,
        )
          .join(", ")
          .toLowerCase()}. Unpublish it first to save it incomplete.`,
      );
    } else {
      setFormError(FAILURE_MESSAGES[failure.kind]);
    }
  }

  function focusFirstError(fieldErrors: ProfileErrors) {
    const first = Object.keys(fieldErrors)[0];
    if (!first) return;
    const target = formRef.current?.querySelector<HTMLElement>(
      `#${fieldId(first)}, [name="${first}"]`,
    );
    target?.focus();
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
      aria-label="Artisan profile"
    >
      {formError && (
        <p role="alert" className="form-error">
          {formError}
        </p>
      )}

      <section className="form-section">
        <h2>Who you are</h2>
        <p>The name people will know you by, and an optional name for your workshop.</p>
        <Field
          name="displayName"
          label={FIELD_LABELS.displayName}
          defaultValue={initial?.displayName}
          required
          maxLength={L.displayNameMax * 2}
          autoComplete="name"
          hint="Your name or the name you sign your work with."
          error={errors.displayName}
        />
        <Field
          name="workshopName"
          label={`${FIELD_LABELS.workshopName} (optional)`}
          defaultValue={initial?.workshopName ?? ""}
          maxLength={L.workshopNameMax * 2}
          autoComplete="organization"
          error={errors.workshopName}
        />
        <FieldShell
          name="locale"
          label={FIELD_LABELS.locale}
          hint="Your biography and story are shown in this language."
          error={errors.locale}
        >
          <select
            id={fieldId("locale")}
            name="locale"
            defaultValue={initial?.locale ?? "es"}
            aria-describedby={describedBy("locale", true, errors.locale)}
          >
            {LOCALES.map((locale) => (
              <option key={locale} value={locale}>
                {LOCALE_NAMES[locale]}
              </option>
            ))}
          </select>
        </FieldShell>
      </section>

      <section className="form-section">
        <h2>Your story</h2>
        <p>A short introduction for the directory, and the longer story of you and your craft.</p>
        <FieldShell
          name="bio"
          label={FIELD_LABELS.bio}
          hint={`At least ${L.bioMin} characters to publish.`}
          counter={{ value: bio, max: L.bioMax }}
          error={errors.bio}
        >
          <textarea
            id={fieldId("bio")}
            name="bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            aria-invalid={errors.bio ? true : undefined}
            aria-describedby={describedBy("bio", true, errors.bio)}
          />
        </FieldShell>
        <FieldShell
          name="story"
          label={`${FIELD_LABELS.story} (optional)`}
          hint="How you learned, who taught you, what your work means. Leave a blank line between paragraphs."
          counter={{ value: story, max: L.storyMax }}
          error={errors.story}
        >
          <textarea
            id={fieldId("story")}
            name="story"
            rows={10}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            aria-invalid={errors.story ? true : undefined}
            aria-describedby={describedBy("story", true, errors.story)}
          />
        </FieldShell>
      </section>

      <section className="form-section">
        <h2>Your craft</h2>
        <p>Choose from the shared vocabulary so buyers can find your work.</p>
        <FieldShell
          name="craftId"
          label={FIELD_LABELS.craftId}
          hint="Required to publish."
          error={errors.craftId}
        >
          <select
            id={fieldId("craftId")}
            name="craftId"
            value={craftId}
            onChange={(e) => setCraftId(e.target.value)}
            aria-invalid={errors.craftId ? true : undefined}
            aria-describedby={describedBy("craftId", true, errors.craftId)}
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
          <p className="field-hint">Choose your main craft to see its techniques.</p>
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
            selected={craftId === initial?.craftId ? initial.techniqueIds : []}
            error={errors.techniqueIds}
          />
        )}
        <Choices
          name="materialIds"
          legend={`${FIELD_LABELS.materialIds} (optional)`}
          hint={`Choose up to ${L.materialsMax}.`}
          options={props.materials}
          selected={initial?.materialIds ?? []}
          error={errors.materialIds}
        />
      </section>

      <section className="form-section">
        <h2>Where you work</h2>
        <p>Your region is required to publish; your town and community are optional.</p>
        <FieldShell name="regionId" label={FIELD_LABELS.regionId} error={errors.regionId}>
          <select
            id={fieldId("regionId")}
            name="regionId"
            defaultValue={initial?.regionId ?? ""}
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
            defaultValue={initial?.locality}
            maxLength={L.localityMax * 2}
            error={errors.locality}
          />
          <Field
            name="community"
            label={`${FIELD_LABELS.community} (optional)`}
            defaultValue={initial?.community}
            maxLength={L.communityMax * 2}
            hint="If your work belongs to a community, name it here."
            error={errors.community}
          />
        </div>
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
