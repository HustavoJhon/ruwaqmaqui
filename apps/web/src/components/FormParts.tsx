// Piezas de formulario compartidas por los editores (perfil y producto): campo con etiqueta, ayuda, contador y
// error asociados (aria-describedby), y grupos de opciones múltiples.
import type { ReactNode } from "react";

/** Longitud tal como la percibe quien escribe (tildes, ñ y emojis cuentan uno). */
const charCount = (value: string) => [...value].length;

export const fieldId = (name: string) => `field-${name}`;

export function describedBy(name: string, hint?: boolean, error?: string) {
  const ids = [hint && `${fieldId(name)}-hint`, error && `${fieldId(name)}-error`].filter(Boolean);
  return ids.join(" ") || undefined;
}

export function FieldShell(props: {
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

export function Choices(props: {
  name: string;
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
