# `craft-taxonomy` — Pruebas

Rigor exigido: **Bajo-Medio** (`docs/architecture/08-testing/estrategia-por-modulo.md`) — "unit sobre consultas, prueba de datos semilla reproducibles". Menor que `catalog` o `commerce`, pero no ausente.

## Unit test — dominio

```ts
// domain/entities/CraftTerm.test.ts
import { describe, it, expect } from "vitest";
import { CraftTerm } from "./CraftTerm";

describe("CraftTerm", () => {
  it("no se puede crear sin nombre", () => {
    expect(() => CraftTerm.create({ nombre: "", descripcion: "algo" })).toThrow();
  });

  it("genera un ID estable que no cambia entre toPersistence() y fromPersistence()", () => {
    const term = CraftTerm.create({ nombre: "Tejido en telar de cintura", descripcion: "..." });
    const restored = CraftTerm.fromPersistence(term.toPersistence());
    expect(restored.id).toBe(term.id);
  });
});
```

## Unit test — aplicación (Command)

```ts
// application/commands/registerCraftTerm.test.ts
import { describe, it, expect, vi } from "vitest";
import { makeRegisterCraftTerm } from "./registerCraftTerm";

describe("registerCraftTerm", () => {
  it("publica TécnicaRegistrada después de guardar", async () => {
    const calls: string[] = [];
    const repository = { saveCraft: vi.fn(async () => calls.push("save")), /* ... */ };
    const eventBus = { publish: vi.fn(async () => calls.push("publish")) };

    await makeRegisterCraftTerm({ repository, eventBus })({ nombre: "Cerámica", descripcion: "..." });

    expect(calls).toEqual(["save", "publish"]); // orden importa — ver EVENT_GUIDE.md
  });

  it("rechaza un input sin nombre antes de tocar el repositorio", async () => {
    const repository = { saveCraft: vi.fn() };
    const command = makeRegisterCraftTerm({ repository, eventBus: fakeEventBus });
    await expect(command({ nombre: "", descripcion: "" })).rejects.toThrow();
    expect(repository.saveCraft).not.toHaveBeenCalled();
  });
});
```

## Integration test — infraestructura (Postgres real)

```ts
// infrastructure/DrizzleCraftTaxonomyRepository.test.ts
import { describe, it, expect } from "vitest";
import { DrizzleCraftTaxonomyRepository } from "./DrizzleCraftTaxonomyRepository";
import { testDb } from "@ruwaqmaqui/db/testing";
import { CraftTerm } from "../domain/entities/CraftTerm";

describe("DrizzleCraftTaxonomyRepository", () => {
  it("persiste y recupera un oficio", async () => {
    const repo = new DrizzleCraftTaxonomyRepository(testDb);
    const term = CraftTerm.create({ nombre: "Tallado en madera", descripcion: "..." });
    await repo.saveCraft(term);
    const found = await repo.getCraft(term.id);
    expect(found?.nombre).toBe("Tallado en madera");
  });

  it("filtra técnicas correctamente por craftId", async () => {
    // dos oficios distintos, confirmar que listTechniquesByCraft no mezcla resultados
  });
});
```

## Integration test — presentación (HTTP)

```ts
// presentation/router.test.ts
import { describe, it, expect } from "vitest";
import { testClient } from "hono/testing";

describe("GET /crafts", () => {
  it("responde 200 sin autenticación (lectura pública)", async () => {
    const res = await testClient(router).crafts.$get();
    expect(res.status).toBe(200);
  });
});

describe("POST /crafts", () => {
  it("responde 403 si el actor no es Administrador", async () => {
    // actor con rol Artesano, no Administrador
  });
});
```

## Datos semilla (verificación de reproducibilidad)

```ts
// scripts/seed/craft-taxonomy.test.ts — confirma que el seed es idempotente
describe("seed de craft-taxonomy", () => {
  it("se puede ejecutar dos veces sin duplicar términos", async () => {
    await seedCraftTaxonomy(testDb);
    await seedCraftTaxonomy(testDb);
    const crafts = await testDb.select().from(craftTerms);
    expect(new Set(crafts.map((c) => c.nombre)).size).toBe(crafts.length);
  });
});
```
