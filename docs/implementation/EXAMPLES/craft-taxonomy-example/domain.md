# `craft-taxonomy` — Capa de dominio

```ts
// domain/entities/CraftTerm.ts
export class CraftTerm {
  private constructor(
    public readonly id: string,
    public readonly nombre: string,
    public readonly descripcion: string
  ) {}

  static create(input: { nombre: string; descripcion: string }): CraftTerm {
    if (!input.nombre.trim()) {
      throw new Error("Un oficio no puede registrarse sin nombre");
    }
    return new CraftTerm(generateId(), input.nombre, input.descripcion);
  }

  static fromPersistence(row: { id: string; nombre: string; descripcion: string }): CraftTerm {
    return new CraftTerm(row.id, row.nombre, row.descripcion);
  }

  toPersistence() {
    return { id: this.id, nombre: this.nombre, descripcion: this.descripcion };
  }
}
```

```ts
// domain/entities/TechniqueTerm.ts
export class TechniqueTerm {
  private constructor(
    public readonly id: string,
    public readonly craftId: string,
    public readonly nombre: string
  ) {}

  static create(input: { craftId: string; nombre: string }): TechniqueTerm {
    if (!input.craftId) {
      throw new Error("Una técnica siempre pertenece a un oficio — no puede crearse sin craftId");
    }
    return new TechniqueTerm(generateId(), input.craftId, input.nombre);
  }

  static fromPersistence(row: { id: string; craft_id: string; nombre: string }): TechniqueTerm {
    return new TechniqueTerm(row.id, row.craft_id, row.nombre);
  }

  toPersistence() {
    return { id: this.id, craft_id: this.craftId, nombre: this.nombre };
  }
}
```

```ts
// domain/events.ts
export type TecnicaRegistradaEvent = {
  type: "TécnicaRegistrada";
  payload: { termId: string; tipo: "oficio" | "tecnica" | "material" | "region" };
  occurredAt: string;
};
```

## Invariante aplicado aquí

Del contrato (`docs/architecture/04-contratos/craft-taxonomy.md`): "Los IDs de términos son estables de por vida — nunca se reutilizan ni se renombran destructivamente". Este dominio no permite actualizar el `id` de un término una vez creado (no existe ningún método que lo mute) — es la forma en que ese invariante se hace cumplir en código, no solo en documentación.
