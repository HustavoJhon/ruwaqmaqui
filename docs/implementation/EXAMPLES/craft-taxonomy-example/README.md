# Ejemplo completo · `modules/craft-taxonomy`

Se eligió este módulo como ejemplo de referencia porque es el más simple del registro (Open Host Service, mayormente de lectura, rigor de testing Bajo-Medio, `docs/architecture/08-testing/estrategia-por-modulo.md`) y ya tiene su contrato completo publicado — nada aquí inventa una regla nueva, todo sigue `docs/architecture/04-contratos/craft-taxonomy.md` al pie de la letra.

## Cómo leer este ejemplo

Sigue el mismo orden que `MODULE_CREATION_GUIDE.md`:

1. `domain.md` — entidades e invariantes
2. `application.md` — Commands y Queries
3. `infrastructure.md` — repositorio Drizzle
4. `presentation.md` — router HTTP
5. `tests.md` — pruebas de cada capa

## Resumen del contrato que este ejemplo implementa

- **Depende de:** `packages/db`, `packages/core` — nada más.
- **Nunca depende de:** ninguno de sus consumidores (`catalog`, `content-authoring`) — un Open Host Service nunca conoce a quien lo consume.
- **Expone:** `registerCraftTerm`, `reportMissingCraft` (Commands); `listCrafts`, `listTechniquesByCraft`, `getCraftTerm` (Queries).
- **Publica:** el evento `TécnicaRegistrada`.
- **Consume:** ningún evento en Fase 0-1.

## Estructura final

```
modules/craft-taxonomy/
├── domain/
│   ├── entities/CraftTerm.ts
│   ├── entities/TechniqueTerm.ts
│   └── events.ts
├── application/
│   ├── commands/registerCraftTerm.ts
│   ├── commands/reportMissingCraft.ts
│   ├── queries/listCrafts.ts
│   ├── queries/listTechniquesByCraft.ts
│   ├── queries/getCraftTerm.ts
│   └── ports.ts
├── infrastructure/
│   └── DrizzleCraftTaxonomyRepository.ts
├── presentation/
│   └── router.ts
├── index.ts
└── package.json
```
