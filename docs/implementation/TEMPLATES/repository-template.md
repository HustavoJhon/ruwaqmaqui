# Template · Repository (puerto + implementación)

El dominio y la aplicación definen la interfaz (puerto); la infraestructura la implementa — nunca al revés (`docs/architecture/00-principios.md`, principio 2).

## Puerto (en `application/ports.ts`)

```ts
export interface <Entidad>RepositoryPort {
  save(entity: <Entidad>): Promise<void>;
  findById(id: string): Promise<<Entidad> | null>;
  // solo los métodos que los Commands/Queries de este módulo realmente usan
}
```

## Implementación Drizzle (en `infrastructure/<Entidad>Repository.ts`)

```ts
import type { Database } from "@ruwaqmaqui/db";
import { <entidadTable> } from "@ruwaqmaqui/db/schema/<módulo>";
import { eq } from "drizzle-orm";
import type { <Entidad>RepositoryPort } from "../application/ports";

export class Drizzle<Entidad>Repository implements <Entidad>RepositoryPort {
  constructor(private readonly db: Database) {}

  async save(entity: <Entidad>): Promise<void> {
    await this.db.insert(<entidadTable>).values(entity.toPersistence())
      .onConflictDoUpdate({ target: <entidadTable>.id, set: entity.toPersistence() });
  }

  async findById(id: string): Promise<<Entidad> | null> {
    const [row] = await this.db.select().from(<entidadTable>).where(eq(<entidadTable>.id, id));
    return row ? <Entidad>.fromPersistence(row) : null;
  }
}
```

## Reglas
- El repositorio nunca hace `JOIN` contra tablas de otro módulo (`RUNBOOKS/database.md`) — si necesita ese dato, lo pide al contrato público del módulo dueño.
- La entidad de dominio (`<Entidad>`) nunca se filtra directamente a `presentation/` — el repositorio la retorna, pero el Command/Query la convierte a `View` antes de salir del módulo.
- El repositorio implementa exactamente el puerto definido en `application/`, ni un método más.

## Checklist al copiar esta plantilla
- [ ] El puerto vive en `application/`, la implementación en `infrastructure/`.
- [ ] Ningún `JOIN` contra tablas de otro módulo.
- [ ] Sufijo `Repository`, prefijo del motor si hace falta distinguir (`Drizzle<Entidad>Repository`).
