# `craft-taxonomy` — Capa de aplicación

```ts
// application/ports.ts
import type { CraftTerm } from "../domain/entities/CraftTerm";
import type { TechniqueTerm } from "../domain/entities/TechniqueTerm";

export interface CraftTaxonomyRepositoryPort {
  saveCraft(term: CraftTerm): Promise<void>;
  saveTechnique(term: TechniqueTerm): Promise<void>;
  listCrafts(): Promise<CraftTerm[]>;
  listTechniquesByCraft(craftId: string): Promise<TechniqueTerm[]>;
  getCraft(craftId: string): Promise<CraftTerm | null>;
}
```

## Commands

```ts
// application/commands/registerCraftTerm.ts
import { z } from "zod";
import { CraftTerm } from "../../domain/entities/CraftTerm";
import type { CraftTaxonomyRepositoryPort } from "../ports";
import type { EventBus } from "@ruwaqmaqui/events";

export const RegisterCraftTermInputSchema = z.object({
  nombre: z.string().min(1).max(120),
  descripcion: z.string().max(2000),
});
export type RegisterCraftTermInput = z.infer<typeof RegisterCraftTermInputSchema>;

export function makeRegisterCraftTerm(deps: { repository: CraftTaxonomyRepositoryPort; eventBus: EventBus }) {
  return async function registerCraftTerm(input: RegisterCraftTermInput): Promise<{ id: string }> {
    const parsed = RegisterCraftTermInputSchema.parse(input);
    const term = CraftTerm.create(parsed);
    await deps.repository.saveCraft(term);
    await deps.eventBus.publish("TécnicaRegistrada", { termId: term.id, tipo: "oficio" });
    return { id: term.id };
  };
}
```

```ts
// application/commands/reportMissingCraft.ts
import { z } from "zod";

export const ReportMissingCraftInputSchema = z.object({
  descripcionLibre: z.string().min(1).max(500),
  reportadoPor: z.string(),
});
export type ReportMissingCraftInput = z.infer<typeof ReportMissingCraftInputSchema>;

export function makeReportMissingCraft(deps: { reportSink: MissingCraftReportPort }) {
  return async function reportMissingCraft(input: ReportMissingCraftInput): Promise<void> {
    const parsed = ReportMissingCraftInputSchema.parse(input);
    // No bloquea al usuario — solo registra la solicitud de ampliación (docs/execution/02-epicas/EPIC-04)
    await deps.reportSink.record(parsed);
  };
}
```

## Queries

```ts
// application/queries/listCrafts.ts
export function makeListCrafts(deps: { repository: CraftTaxonomyRepositoryPort }) {
  return async function listCrafts(): Promise<CraftTermView[]> {
    const crafts = await deps.repository.listCrafts();
    return crafts.map((c) => ({ id: c.id, nombre: c.nombre, descripcion: c.descripcion }));
  };
}
```

```ts
// application/queries/listTechniquesByCraft.ts
export function makeListTechniquesByCraft(deps: { repository: CraftTaxonomyRepositoryPort }) {
  return async function listTechniquesByCraft(craftId: string): Promise<TechniqueTermView[]> {
    const techniques = await deps.repository.listTechniquesByCraft(craftId);
    return techniques.map((t) => ({ id: t.id, craftId: t.craftId, nombre: t.nombre }));
  };
}
```

```ts
// application/queries/getCraftTerm.ts
export function makeGetCraftTerm(deps: { repository: CraftTaxonomyRepositoryPort }) {
  return async function getCraftTerm(craftId: string): Promise<CraftTermView | null> {
    const craft = await deps.repository.getCraft(craftId);
    return craft ? { id: craft.id, nombre: craft.nombre, descripcion: craft.descripcion } : null;
  };
}
```

## Nota sobre autorización

`registerCraftTerm` es de uso interno/administrativo (`docs/architecture/04-contratos/craft-taxonomy.md`: "no expuesto a artesanos directamente en Fase 0") — su Command verifica autorización de rol `Administrador` antes de ejecutar, a diferencia de las Queries de este módulo, que son de lectura pública sin restricción.
