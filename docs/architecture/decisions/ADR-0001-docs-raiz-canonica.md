# ADR-0001 · `docs/` como única raíz documental

**Estado:** Aceptada
**Fecha:** 2026-11-15
**Decisores:** Product owner (instrucción explícita), ejecutado por Claude
**Sustituye / precisa a:** la nota de higiene documental de `docs/architecture/README.md`

## Contexto

Hasta esta fecha convivían dos carpetas de documentación:

- `doc/`: 7 archivos y 24 líneas en total, de la planificación temprana (commit `daea53a`). 3 archivos vacíos y 4 con fragmentos.
- `docs/`: 120 documentos estructurados en `architecture/`, `execution/`, `development/` e `implementation/`, sin índice raíz.

Además, toda la documentación de `docs/` cita como **"única fuente de verdad estratégica"** cinco documentos congelados en v1.0: Arquitectura Técnica (`ARQ`), Domain & Product Bible (`DOM`), Business Domain Bible (`BIZ`), Governance, Trust & Operations Bible (`GOV`) y Master Product Blueprint (`BP`). **Ninguno de los cinco está en el repositorio ni en su historial de Git.** Una sesión futura no puede consultarlos.

## Decisión

1. `docs/` es la **única raíz documental** del proyecto. `docs/README.md` es su índice central.
2. `doc/` se retira. Su contenido no vacío se mueve con `git mv` a `docs/archive/legacy-doc/`, con una tabla que clasifica cada archivo. Los dos archivos vacíos se eliminan.
3. **Se conservan las carpetas existentes de `docs/`** (`architecture/`, `execution/`, `development/`, `implementation/`) en su ubicación actual. La estructura propuesta en la instrucción de esta sesión se adapta a ellas en lugar de recrearlas:

   | Estructura propuesta                            | Dónde vive realmente                                                                                                                                               |
   | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `product/*`                                     | `docs/product/` (nuevo)                                                                                                                                            |
   | `architecture/architecture.md`                  | `docs/architecture/README.md` + `00-principios.md` (existentes)                                                                                                    |
   | `architecture/bounded-contexts.md`              | `docs/architecture/02-modulos/` (registro existente + mapa nuevo)                                                                                                  |
   | `architecture/data-model.md`, `integrations.md` | **No se crean todavía**: no hay modelo de datos implementado ni proveedores confirmados. Las restricciones conocidas están en los contratos y en los ADR 0002–0004 |
   | `architecture/decisions/`                       | `docs/architecture/decisions/` (nuevo)                                                                                                                             |
   | `development/PROGRESS_TRACKER.md`, `sessions/`  | Existentes, sin mover                                                                                                                                              |
   | `development/tasks/`                            | `docs/execution/09-task-specifications/` (existente)                                                                                                               |
   | `development/testing.md`                        | `docs/implementation/TESTING_GUIDE.md` + `docs/architecture/08-testing/` (existentes)                                                                              |
   | `operations/*`, `runbooks/`                     | `docs/implementation/RUNBOOKS/` (existente)                                                                                                                        |
   | `research/*`                                    | **No se crea todavía**: no existe investigación de mercado real y no se inventa. Las preguntas de investigación están en `docs/product/open-questions.md`          |

4. **Fuente de verdad de producto dentro del repositorio**: `docs/product/` recoge la visión y las decisiones oficiales del product owner. Estas **prevalecen** sobre cualquier afirmación atribuida a la serie estratégica externa que las contradiga (ver ADR-0002 a ADR-0005). Las citas a `ARQ`/`DOM`/`BIZ`/`GOV`/`BP` se conservan como trazabilidad histórica, pero su contenido no puede verificarse desde el repositorio.
5. El contenido de la documentación existente sigue en **español**, y la documentación nueva también se escribe en español por coherencia. Los identificadores de código, módulos y commits van en inglés (`architecture/07-convenciones/nombres.md`).

## Alternativas consideradas

- **Reorganizar físicamente `docs/` según la estructura propuesta** (mover `execution/` a `development/tasks/`, `implementation/RUNBOOKS/` a `operations/runbooks/`, etc.). Se descartó porque rompería cientos de referencias cruzadas en 120 documentos sin aportar información nueva.
- **Crear todos los archivos propuestos aunque estén vacíos** (`research/market-research.md`, `data-model.md`…). Se descartó: los archivos vacíos fueron justamente el problema de `doc/`, y fingen una información que no existe.
- **Borrar `doc/` sin archivar.** Se descartó para conservar el historial y las observaciones tempranas.

## Consecuencias

- Una sesión nueva empieza por `docs/README.md`.
- Mientras los cinco documentos estratégicos no se incorporen al repositorio, toda cita a ellos es **no verificable**. Se registra como pregunta abierta prioritaria (`docs/product/open-questions.md`, Q-001).
- El `README.md` raíz apunta a `docs/README.md`.

## Documentos afectados

- `docs/README.md` (nuevo), `docs/archive/legacy-doc/` (nuevo)
- `docs/architecture/README.md` (nota marcada como resuelta)
- `docs/architecture/01-repositorio/estructura-fisica.md` (árbol actualizado)
- `README.md` raíz

## Preguntas abiertas

- Q-001: ¿Se incorporarán al repositorio los cinco documentos estratégicos (`ARQ`, `DOM`, `BIZ`, `GOV`, `BP`)? Si es así, el lugar propuesto es `docs/strategy/`.
