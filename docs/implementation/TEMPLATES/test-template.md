# Template · Tests (por capa)

Ver `TESTING_GUIDE.md` para qué probar y qué no en cada capa.

## Unit test — `domain/`

```ts
import { describe, it, expect } from "vitest";
import { <Entidad> } from "../domain/entities/<Entidad>";

describe("<Entidad> — invariantes", () => {
  it("no permite crearse sin <campo requerido>", () => {
    expect(() => <Entidad>.create({ /* input inválido */ })).toThrow();
  });

  it("aplica la regla de negocio <invariante de DOM §11>", () => {
    // caso positivo Y negativo del invariante — nunca solo uno
  });
});
```

## Unit test — `application/` (con fakes de los puertos)

```ts
import { describe, it, expect, vi } from "vitest";
import { make<VerboSustantivo> } from "../application/commands/<verboSustantivo>";

describe("<verboSustantivo>", () => {
  it("rechaza si el actor no tiene permiso", async () => {
    const fakeRepo = { save: vi.fn(), findById: vi.fn() };
    const fakePermissions = { can: vi.fn().mockResolvedValue(false) };
    const command = make<VerboSustantivo>({ repository: fakeRepo, permissions: fakePermissions, eventBus: fakeEventBus });

    await expect(command(validInput, { actorId: "sin-permiso" })).rejects.toThrow();
    expect(fakeRepo.save).not.toHaveBeenCalled();
  });

  it("publica el evento solo después de persistir", async () => {
    // verificar orden: save() llamado antes que eventBus.publish()
  });
});
```

## Integration test — `infrastructure/` (contra Postgres real)

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { Drizzle<Entidad>Repository } from "../infrastructure/<Entidad>Repository";
import { testDb } from "@ruwaqmaqui/db/testing"; // conexión a Postgres de prueba

describe("Drizzle<Entidad>Repository", () => {
  it("persiste y recupera correctamente", async () => {
    const repo = new Drizzle<Entidad>Repository(testDb);
    const entity = <Entidad>.create(validInput);
    await repo.save(entity);
    const found = await repo.findById(entity.id);
    expect(found).toEqual(entity);
  });
});
```

## Integration test — `presentation/` (HTTP)

```ts
import { describe, it, expect } from "vitest";
import { testClient } from "hono/testing";
import { createCatalogRouter } from "../presentation/router";

describe("POST /catalog/products", () => {
  it("responde 401 sin autenticación", async () => {
    const res = await testClient(router).products.$post({ json: validInput });
    expect(res.status).toBe(401);
  });

  it("responde 400 con input inválido", async () => {
    // input que viola el esquema Zod
  });

  it("responde 201 con input válido y actor autorizado", async () => {
    // camino feliz
  });
});
```

## Checklist al copiar esta plantilla
- [ ] Cada invariante de dominio tocado tiene un caso positivo Y uno negativo.
- [ ] Los tests de `application/` usan fakes de los puertos, nunca la base de datos real.
- [ ] Los tests de `infrastructure/` usan Postgres real (local o de test), nunca un mock del ORM.
- [ ] Los tests de `presentation/` cubren autenticación, validación de entrada y camino feliz — como mínimo esos tres casos.
