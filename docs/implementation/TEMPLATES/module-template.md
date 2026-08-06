# Template · Módulo nuevo

Copia esta estructura literal al crear `modules/<nombre>/` (`MODULE_CREATION_GUIDE.md`, paso 2).

```
modules/<nombre>/
├── domain/
│   ├── entities/
│   ├── value-objects/
│   └── events.ts
├── application/
│   ├── commands/
│   ├── queries/
│   └── ports.ts
├── infrastructure/
│   ├── <Nombre>Repository.ts
│   └── adapters/
├── presentation/
│   └── router.ts
├── index.ts
└── package.json
```

## `package.json` mínimo

```json
{
  "name": "@ruwaqmaqui/<nombre>",
  "version": "0.0.0",
  "private": true,
  "main": "./index.ts",
  "types": "./index.ts",
  "dependencies": {
    "@ruwaqmaqui/core": "workspace:*",
    "@ruwaqmaqui/db": "workspace:*",
    "@ruwaqmaqui/events": "workspace:*"
  }
}
```

Añade solo las dependencias de `packages/*` que el contrato del módulo (`docs/architecture/04-contratos/<nombre>.md`) realmente permite — nunca todas por defecto.

## `index.ts` — único punto de exportación pública

```ts
// index.ts
export type { ProductView, PublishProductInput } from "./application/commands/publishProduct";
export { createCatalogModule } from "./module";

// NUNCA exportar nada directamente de domain/, application/ o infrastructure/
// más allá de lo que este archivo re-exporta explícitamente.
```

## Composition root del módulo (sin contenedor de DI)

```ts
// module.ts
export function createCatalogModule(deps: {
  db: Database;
  eventBus: EventBus;
  provenanceTrust: ProvenanceTrustPort;
}) {
  const repository = new DrizzleProductRepository(deps.db);
  return {
    router: createCatalogRouter({ repository, eventBus: deps.eventBus, provenanceTrust: deps.provenanceTrust }),
  };
}
```

Ensamblado luego en `apps/api/src/main.ts` junto a los demás módulos (`docs/architecture/00-principios.md`, principio 5).

## Checklist al copiar esta plantilla
- [ ] El nombre del módulo coincide exactamente con `docs/architecture/02-modulos/registro-modulos.md`.
- [ ] El contrato ya existe en `docs/architecture/04-contratos/<nombre>.md`.
- [ ] Ninguna carpeta de más (no anticipar capacidades de fases futuras dentro del módulo).
