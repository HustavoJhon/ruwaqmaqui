# Testing Guide

Qué probar en cada capa, qué no probar, y cuánto rigor exigir según el módulo — aplicación operativa de `docs/architecture/08-testing/estrategia-por-modulo.md` y del stack ya decidido (Vitest para unit/integración, Playwright para E2E acotado a flujos críticos, `ARQ §13`).

## Qué probar por capa

| Capa | Qué se prueba | Cómo |
|---|---|---|
| `domain/` | Invariantes y reglas de negocio puras | Unit test, sin mocks de infraestructura — el dominio no depende de nada externo, así que su prueba tampoco |
| `application/` | Orquestación del caso de uso (Command/Query) | Unit test con fakes/mocks de los puertos definidos en `application/` (repositorio falso en memoria, bus de eventos falso) |
| `infrastructure/` | Que el repositorio realmente persiste y lee bien | Integration test contra PostgreSQL real (local o de test) — nunca contra un mock del propio driver |
| `presentation/` | Contrato HTTP: request válida, request inválida, autorización | Integration test de request/response contra el router real |

## Qué probar siempre, sin excepción

- **Cada invariante de negocio** (`DOM §11`) que el módulo toca tiene al menos una prueba que confirme explícitamente que **no puede violarse** — no basta con probar el camino feliz. Ejemplo: si el módulo es `catalog`, debe existir una prueba que confirme que publicar un Producto sin Verificación Nivel 2 falla, no solo una que confirme que publicarlo con Nivel 2 funciona.
- **El caso negativo de cada Acceptance Criteria** de la Task Specification correspondiente (`docs/execution/09-task-specifications/`), no solo el positivo.
- **La autorización** — que un actor sin el rol/permiso correcto no puede ejecutar la acción, probado a nivel de `application/`, no solo verificado visualmente en la UI.

## Qué NO probar

- Lógica interna de librerías de terceros ya probadas (Drizzle, Better Auth, Hono) — se prueba la integración con ellas, no su comportamiento interno.
- Que TypeScript infiere el tipo correcto — el compilador ya lo garantiza; una prueba en tiempo de ejecución para eso es ruido, no cobertura útil.
- Detalles de implementación privados que no forman parte del contrato público del módulo (`docs/architecture/04-contratos/<módulo>.md`) — si cambian sin cambiar el contrato, la prueba no debería romperse.
- Comportamiento ya cubierto por un gate de infraestructura (ej. no se re-prueba que PostgreSQL en sí funciona — eso ya lo verificó `docs/execution/09-task-specifications/T14-aplicar-migracion-validar.md`).

## Cobertura esperada según el módulo

Referencia directa a `docs/architecture/08-testing/estrategia-por-modulo.md` — no se repite la tabla completa aquí, solo el resumen operativo:

| Rigor | Qué significa en la práctica |
|---|---|
| **Alto** (`identity`, `permissions-audit`, `provenance-trust`, `catalog`, `commerce`, `trust-safety`) | Unit exhaustivo de invariantes + integración de los flujos completos + al menos una prueba explícita de intento de bypass (de rol o de regla de negocio) |
| **Medio** (`reputation-reviews`, `content-authoring`, `artisan-identity`, `notifications`, `moderation`) | Unit de las reglas propias + integración de al menos el flujo principal |
| **Bajo-Medio** (`craft-taxonomy`) | Unit sobre consultas + verificación de datos semilla reproducibles |
| **Bajo** (`administration`) | Integración de agregación — no tiene dominio propio que testear en unidad |

## Errores comunes

- Escribir solo pruebas del camino feliz y dar la cobertura por suficiente.
- Probar `infrastructure/` con un mock del ORM en vez de una base de datos real — no detecta problemas reales de mapeo o de constraints.
- Duplicar la misma prueba en `application/` y `presentation/` sin que aporten señal distinta — cada capa prueba lo que le corresponde, no todo en todas partes.

## Referencias
- `docs/architecture/08-testing/estrategia-por-modulo.md`
- `docs/execution/06-calidad/checklist-qa-template.md`
- `TEMPLATES/test-template.md`
