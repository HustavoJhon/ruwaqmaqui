# `craft-taxonomy` — Capa de infraestructura

## Esquema (`packages/db/schema/craft-taxonomy.ts`)

```ts
import { pgTable, text } from "drizzle-orm/pg-core";

export const craftTerms = pgTable("craft_terms", {
  id: text("id").primaryKey(),               // ULID/UUIDv7, ver packages/core
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion").notNull(),
});

export const techniqueTerms = pgTable("technique_terms", {
  id: text("id").primaryKey(),
  craftId: text("craft_id").notNull().references(() => craftTerms.id),
  nombre: text("nombre").notNull(),
});
```

Nota de ownership (`RUNBOOKS/database.md`): este esquema es propiedad exclusiva del equipo Core Platform (`docs/architecture/02-modulos/registro-modulos.md`) — ningún otro módulo lo modifica, aunque `catalog` y `content-authoring` lo consulten.

## Repositorio

```ts
// infrastructure/DrizzleCraftTaxonomyRepository.ts
import type { Database } from "@ruwaqmaqui/db";
import { craftTerms, techniqueTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { eq } from "drizzle-orm";
import { CraftTerm } from "../domain/entities/CraftTerm";
import { TechniqueTerm } from "../domain/entities/TechniqueTerm";
import type { CraftTaxonomyRepositoryPort } from "../application/ports";

export class DrizzleCraftTaxonomyRepository implements CraftTaxonomyRepositoryPort {
  constructor(private readonly db: Database) {}

  async saveCraft(term: CraftTerm): Promise<void> {
    await this.db.insert(craftTerms).values(term.toPersistence());
  }

  async saveTechnique(term: TechniqueTerm): Promise<void> {
    await this.db.insert(techniqueTerms).values(term.toPersistence());
  }

  async listCrafts(): Promise<CraftTerm[]> {
    const rows = await this.db.select().from(craftTerms);
    return rows.map(CraftTerm.fromPersistence);
  }

  async listTechniquesByCraft(craftId: string): Promise<TechniqueTerm[]> {
    const rows = await this.db.select().from(techniqueTerms).where(eq(techniqueTerms.craftId, craftId));
    return rows.map(TechniqueTerm.fromPersistence);
  }

  async getCraft(craftId: string): Promise<CraftTerm | null> {
    const [row] = await this.db.select().from(craftTerms).where(eq(craftTerms.id, craftId));
    return row ? CraftTerm.fromPersistence(row) : null;
  }
}
```

Nota: **ningún `JOIN`** contra tablas de `catalog` ni de ningún otro módulo, incluso siendo el módulo más consultado del sistema (`docs/architecture/03-dependencias/dependencias-permitidas.md`) — cada consumidor consulta este repositorio a través del contrato público del módulo, nunca accede a `craft_terms`/`technique_terms` directamente.
