# Implementation Plan · EPIC-01 — Infraestructura técnica base

**Fuente de alcance:** `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (no se amplía, no se reinterpreta — este plan solo descompone sus 4 Features y 6 Historias en tareas ejecutables).
**Fuente de arquitectura:** `docs/architecture/01-repositorio/estructura-fisica.md`, `docs/architecture/09-migraciones/estrategia-migraciones.md`, `docs/architecture/00-principios.md`.
**Estado de este documento:** plan — no se ha escrito código, configuración ni scaffolding como parte de su elaboración.
**Regla de este plan:** ninguna tarea aquí decide algo que la arquitectura ya decidió. Si una tarea pareciera requerir una decisión nueva, se detiene y se escala — no se decide sobre la marcha (`docs/architecture/11-acoplamiento`, regla 7, aplicada aquí a nivel de tarea).

---

## 1. Orden exacto de tareas

### Bloque 1 — Monorepo y tooling (`FEAT-01.1`)

| ID | Tarea | Historia origen |
|---|---|---|
| T01 | Confirmar línea base del repositorio actual (inventario de `package.json`, `bun.lock`, estructura `src/`) — sin cambios, solo verificación de que el estado no ha divergido de la auditoría original | — (precondición) |
| T02 | Instalar Turborepo como dependencia de desarrollo raíz y crear `turbo.json` con tareas `build`/`lint`/`typecheck`/`test`/`dev` | US-01.1.1 |
| T03 | Convertir `package.json` raíz en manifiesto de workspace de Bun (`workspaces`: `apps/*`, `modules/*`, `packages/*`) | US-01.1.1 |
| T04 | Crear la topología física completa de `docs/architecture/01-repositorio/estructura-fisica.md`: `apps/{site,web,api}` y los 13 `modules/*` de Fase 0-1 y los 9 `packages/*`, cada uno con `package.json` mínimo, sin lógica | US-01.1.1 |
| T05 | Migrar el código fuente actual (`src/server/index.ts`→`apps/api`; `src/client`,`src/routes`→`apps/web`; `src/server/db`,`src/server/auth`→`packages/db`,`packages/auth`) — movimiento mecánico, sin refactor de lógica | US-01.1.1 |
| T06 | Ajustar `tsconfig.json`, `vite.config.ts` y los `package.json` de cada paquete para que imports y alias (`@/`) resuelvan tras la reubicación | US-01.1.1 |
| T07 | **Gate**: verificar que `bun run dev` y `bun run build` funcionan de extremo a extremo tras la reorganización | US-01.1.1 |
| T08 | Configurar Husky sobre los hooks de Git existentes | US-01.1.2 |
| T09 | Configurar lint-staged (Oxlint + Oxfmt) y Commitlint (Conventional Commits) | US-01.1.2 |
| T10 | Probar el flujo de pre-commit con un commit deliberadamente inválido (lint roto + mensaje no convencional) para confirmar que ambos se bloquean | US-01.1.2 |

### Bloque 2 — Migración de base de datos a PostgreSQL (`FEAT-01.2`)

| ID | Tarea | Historia origen |
|---|---|---|
| T11 | Provisionar PostgreSQL gestionado para desarrollo/staging — **tarea externa, no de código** | US-01.2.1 |
| T12 | Actualizar `drizzle.config.ts` al dialecto `postgres` y mover el esquema actual (`users`,`sessions`,`accounts`,`verifications`) a `packages/db/schema/` | US-01.2.1 |
| T13 | Generar la migración inicial de PostgreSQL con `drizzle-kit generate` a partir del esquema existente | US-01.2.1 |
| T14 | Aplicar la migración en un entorno de prueba aislado (Postgres local vía Docker Compose, **no** requiere esperar a T11) y validar contra el flujo de auth ya existente | US-01.2.1 |
| T15 | Actualizar la conexión de base de datos en `packages/db` para usar el driver de Postgres en vez de `bun:sqlite` | US-01.2.1 |
| T16 | Definir la convención ULID/UUIDv7 para identificadores de tablas nuevas (aplica hacia adelante; las 4 tablas de auth existentes se evalúan aparte según si ya tienen datos reales en algún entorno) | US-01.2.2 |
| T17 | Actualizar `.env.example` y el esquema Zod de variables de entorno (`packages/config`) para incluir `DATABASE_URL` de Postgres — sin secretos reales en el repositorio | US-01.2.1 |
| T18 | **Gate**: confirmar que `db:studio`, `db:generate`, `db:push` funcionan contra Postgres | US-01.2.1 |

### Bloque 3 — CI/CD básico (`FEAT-01.3`)

| ID | Tarea | Historia origen |
|---|---|---|
| T19 | Crear el workflow de GitHub Actions: jobs `lint`/`typecheck`/`test`/`build`, usando el grafo de Turborepo para limitar el alcance a lo afectado | US-01.3.1 |
| T20 | Añadir un servicio de PostgreSQL al pipeline de CI (contenedor de servicio) para pruebas de integración con base de datos en CI, no solo en local | US-01.3.1 |
| T21 | **Gate**: verificar el pipeline con una PR trivial (debe pasar en verde) y una PR con un test roto a propósito (debe bloquear el merge) | US-01.3.1 |

### Bloque 4 — Observabilidad mínima (`FEAT-01.4`)

| ID | Tarea | Historia origen |
|---|---|---|
| T22 | Añadir logger estructurado (JSON) en `apps/api`, reemplazando los `console.log` sueltos ya señalados en la auditoría original | US-01.4.1 |
| T23 | Implementar `/health` en `apps/api`, reportando el estado de la conexión a PostgreSQL | US-01.4.1 |
| T24 | **Gate**: verificar la degradación controlada de `/health` apagando deliberadamente la base de datos en un entorno de prueba | US-01.4.1 |

### Bloque 5 — Cierre de EPIC-01

| ID | Tarea |
|---|---|
| T25 | Ejecutar íntegramente el Checklist técnico (§5) y el Checklist QA (§6) de este plan como validación final |
| T26 | Marcar EPIC-01 como "Implementada" en `docs/execution/01-product-backlog.md` (solo el campo Estado — no se toca alcance), habilitando el inicio de EPIC-02 |

---

## 2. Dependencias

```mermaid
graph TD
  T01 --> T02 --> T03 --> T04
  T04 --> T05 --> T06 --> T07
  T04 --> T08 --> T09 --> T10
  T04 --> T12 --> T13 --> T14 --> T15 --> T16 --> T17 --> T18
  T11 -.no bloquea T12-T18, solo el cutover final.-> T18
  T07 --> T19
  T18 --> T19
  T19 --> T20 --> T21
  T05 --> T22
  T15 --> T22
  T22 --> T23 --> T24
  T07 --> T25
  T10 --> T25
  T18 --> T25
  T21 --> T25
  T24 --> T25
  T25 --> T26
```

**Lectura de la excepción marcada**: T11 (provisión de PostgreSQL gestionado) es una tarea externa de procurement/cuenta con el mayor tiempo de espera de todo el bloque — pero **no bloquea** el desarrollo de T12 a T18, porque esas tareas se validan contra un PostgreSQL local vía Docker Compose (infraestructura que ya existe en el repositorio, `docker-compose.yml`). T11 solo bloquea el momento en que staging/producción reciben el cambio real. Sacar T11 de la ruta crítica es la decisión de secuenciación más importante de este plan — iniciar T11 el primer día en paralelo a todo lo demás, sin esperar a que ningún bloque de código lo necesite.

---

## 3. Riesgos

| Riesgo | Tarea afectada | Mitigación |
|---|---|---|
| La reubicación mecánica de código (T05) introduce una regresión silenciosa en el flujo de auth ya funcional | T05, T07 | T07 es un gate explícito antes de continuar — no se avanza al Bloque 2 sin `dev`/`build` verificados de extremo a extremo |
| T11 (PostgreSQL gestionado) se retrasa por procesos externos (aprobación de cuenta, facturación) y genera la falsa percepción de que bloquea el resto | T11 | Ya mitigado en el diseño de dependencias (§2) — comunicar explícitamente al equipo que T11 corre en paralelo, no en la ruta crítica |
| La migración de esquema (T12-T13) pierde compatibilidad con el adaptador de Better Auth al cambiar de SQLite a Postgres | T12, T14 | T14 valida explícitamente contra el flujo de auth existente antes de tocar el driver de conexión (T15) |
| El pipeline de CI (T19) se declara "listo" sin haberse probado con un fallo real, dando falsa confianza | T21 | T21 exige explícitamente una PR con fallo deliberado, no solo una PR exitosa |
| Los hooks de pre-commit (T08-T09) se configuran pero nadie los prueba contra un commit inválido antes de darlos por hechos | T10 | T10 es un gate explícito con prueba negativa, igual que T21 |
| El health check (T23) reporta "sano" incluso con la base de datos caída, dando una falsa señal de disponibilidad | T23, T24 | T24 exige la prueba negativa explícita: apagar la base de datos y confirmar que `/health` lo refleja |
| Se generan secretos o cadenas de conexión reales durante las pruebas de T14/T17 y quedan expuestos en commits o logs | T14, T17 | Ninguna credencial real se usa fuera de entornos aislados; `.env.example` nunca contiene valores reales — ya es una regla del `.gitignore` existente, se reconfirma aquí explícitamente |

---

## 4. Validaciones

Cada bloque tiene su propio gate (marcado arriba con **Gate**) — ninguno es opcional, ninguno se salta por presión de avanzar más rápido.

| Bloque | Validación de cierre |
|---|---|
| Bloque 1 | `bun run dev` levanta `apps/api` y `apps/web` sin error; `bun run build` completa sin error; un commit inválido es rechazado localmente |
| Bloque 2 | El esquema de auth migrado a Postgres pasa las mismas pruebas de registro/login/verificación que pasaba sobre SQLite; `db:studio`/`db:generate`/`db:push` funcionan contra Postgres |
| Bloque 3 | Una PR trivial pasa en verde; una PR con test roto queda bloqueada sin intervención manual |
| Bloque 4 | `/health` responde 200 con la base de datos disponible y refleja explícitamente el fallo cuando la base de datos está caída |

**Validación end-to-end de todo EPIC-01** (después de T24, antes de T25): levantar el entorno completo desde cero (`bun install && bun run build && bun run dev`) en una máquina limpia o contenedor nuevo, confirmar que el flujo de auth funciona sobre Postgres, que el pipeline de CI está verde en la rama, y que `/health` responde correctamente. Esta es la prueba que demuestra que EPIC-01 es una base real y no una colección de piezas que solo funcionan por separado.

---

## 5. Checklist técnico

- [ ] Monorepo con Turborepo funcional; `turbo run build` reconstruye solo lo afectado por un cambio de prueba
- [ ] Estructura física completa creada exactamente como en `docs/architecture/01-repositorio/estructura-fisica.md` (13 módulos de Fase 0-1 + 9 packages + 3 apps)
- [ ] Código existente reubicado sin pérdida de funcionalidad (T05-T07 verificados)
- [ ] PostgreSQL gestionado provisionado en al menos un entorno no local (T11, aunque no bloquee el resto) *(2026-12-17: D7.1–D7.8 aprobadas: Neon, `aws-sa-east-1` provisional y solo staging ([ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7», [sesión 034](../../development/sessions/2026-12-17-session-034.md)). Sin provisionar: falta que el propietario cree la cuenta y la instancia, y verificarla)*
- [x] Esquema de Drizzle migrado a dialecto `postgres`, con migraciones versionadas en el repositorio *(T12/T13; confirmado por el gate T18, 2026-12-13: `db:generate`, `db:migrate` (×2), `db:studio` y `db:push` (desechable) contra PostgreSQL 18.7, [sesión 023](../../development/sessions/2026-12-13-session-023.md))*
- [x] Conexión de `packages/db` usando el driver de Postgres, sin referencias residuales a `bun:sqlite` *(T15, 2026-12-13, [sesión 019](../../development/sessions/2026-12-13-session-019.md))*
- [x] Convención ULID/UUIDv7 documentada y lista para aplicarse a toda tabla nueva desde EPIC-02 en adelante *(T16, 2026-12-13: `generateId()` UUIDv7 en `packages/core`, [DEC-001](../../development/decisions/DEC-LOG.md), `RUNBOOKS/database.md`)*
- [x] `.env.example` actualizado, sin secretos reales; esquema Zod de variables de entorno validando al arranque *(T17, [sesión 021](../../development/sessions/2026-12-13-session-021.md); evidencia revisada de nuevo el 2026-12-13: `.env.example` versionado y `.env`/`.env.*` ignorados, `packages/config` 35/35, `apps/api/src/env.test.ts` 9/9, y `apps/api` sin variables no arranca y nombra las 3 obligatorias)*
- [x] Pipeline de GitHub Actions con jobs `lint`/`typecheck`/`test`/`build`, con servicio de PostgreSQL disponible en CI *(2026-12-13: ejecución real `49205117500` en la PR #1, los cuatro jobs en verde y PostgreSQL 18.7 de servicio; T19 AC2 y el gate T21 siguen abiertos. [Sesión 026](../../development/sessions/2026-12-13-session-026.md).)*
- [ ] Husky + lint-staged + Commitlint activos y verificados con una prueba negativa
- [x] Logger estructurado reemplazando los `console.log` sueltos identificados en la auditoría original *(2026-12-13, T22: logger JSON en `apps/api`, sin `console` ni supresiones; avisos de Better Auth aún en texto plano. [Sesión 029](../../development/sessions/2026-12-13-session-029.md).)* *(2026-12-14, T24: los avisos de Better Auth ya salen en JSON, sin SQL ni parámetros. [Sesión 031](../../development/sessions/2026-12-14-session-031.md).)*
- [x] `/health` implementado y verificado con la base de datos tanto disponible como caída *(2026-12-14: implementado en T23, [sesión 030](../../development/sessions/2026-12-14-session-030.md); gate T24 verificado en la [sesión 031](../../development/sessions/2026-12-14-session-031.md): 503 con la base detenida, 200 al restaurarla sin reiniciar la API, con el mismo PID)*

## 6. Checklist QA

- [ ] Un desarrollador nuevo puede clonar el repositorio, ejecutar `bun install && bun run dev` y tener el entorno funcionando sin pasos no documentados
- [ ] Un commit con lint roto no llega a GitHub (bloqueado localmente por el hook, no solo detectado después en CI)
- [ ] Un PR con un test que falla queda visiblemente bloqueado en la interfaz de GitHub, sin ambigüedad sobre por qué
- [ ] El flujo de registro/verificación/login funciona igual después de la migración a Postgres que antes, sin regresión perceptible para el usuario final *(2026-12-13, T14b: registro, login, sesión y logout verificados por HTTP sobre PostgreSQL ([sesión 020](../../development/sessions/2026-12-13-session-020.md)). Siguen sin verificar: la «verificación» de email, excluida por D2, y la experiencia del usuario final, porque los formularios web son de EPIC-02)*
- [ ] `/health` es consultado y responde correctamente desde una máquina distinta a la que corre el servidor (no solo `localhost`)
- [ ] Ningún archivo de configuración commiteado contiene una credencial real (revisión manual explícita antes de cerrar el epic) *(2026-12-13, T17: `.env.example` solo contiene marcadores no funcionales y secreto vacío, comprobado por `packages/config/src/env-example.test.ts`. `.env` y `.env.*` en `.gitignore`. La revisión manual de cierre sigue pendiente: T25)*

## 7. Definition of Done (específico de EPIC-01)

Además del DoD transversal ya definido en `docs/execution/06-calidad/definition-of-done.md`, EPIC-01 se considera Hecho únicamente cuando:

- [ ] Los tres gates de bloque (T07, T18, T21, T24) están todos verificados, no solo implementados *(2026-12-13: gate T18 verificado, [sesión 023](../../development/sessions/2026-12-13-session-023.md); gate T21 verificado, [sesión 028](../../development/sessions/2026-12-13-session-028.md); gate T24 verificado, [sesión 031](../../development/sessions/2026-12-14-session-031.md))*
- [ ] La validación end-to-end de §4 se ejecutó y pasó en un entorno limpio, no solo en la máquina de quien desarrolló
- [ ] El Checklist técnico (§5) y el Checklist QA (§6) están completos al 100% — EPIC-01 es la base de las 13 épicas restantes de Fase 0-1; un ítem pendiente aquí se propaga como riesgo a todas ellas
- [ ] No queda ninguna referencia activa a SQLite en el código de aplicación (solo puede permanecer en el historial de Git, nunca en una rama activa) *(2026-12-13, T15: cumplido en `packages/` y `apps/`. Queda `DATABASE_URL=/data/sqlite.db` en `docker-compose.yml`, que no se ha modificado; se revisa en T25)* *(2026-12-16, preparación de T25: `docker-compose.yml` ya no usa SQLite, sino `DATABASE_URL` del entorno; [sesión 033](../../development/sessions/2026-12-16-session-033.md). La verificación final del ítem sigue en T25)*
- [ ] EPIC-02 puede empezar sin que su equipo necesite tomar ninguna decisión de infraestructura que debiera haberse resuelto aquí

---

## 8. Qué puede hacerse en paralelo

| Pista paralela A | Pista paralela B | Punto de sincronización |
|---|---|---|
| T11 (provisión externa de PostgreSQL) | Todo el resto del plan (T01-T10, T12-T24) | T18/T25 — solo antes del cutover a staging/producción real |
| T08-T10 (hooks de Git) | T05-T07 (migración de código) | Ambas requieren T04 (estructura creada); no dependen entre sí |
| T12-T18 (Bloque 2, base de datos) | T05-T10 (Bloque 1, resto de monorepo) | Ambas solo requieren T04; pueden avanzar con dos desarrolladores distintos desde ese punto |
| T22 (logger estructurado) | T08-T21 (hooks y CI) | T22 solo depende de T05 y T15 — no de CI ni de hooks |

**Regla práctica**: con un único desarrollador, seguir el orden lineal T01→T26 tal como está numerado. Con dos o más, dividir en cuanto T04 esté cerrado: una persona continúa Bloque 1 (T05-T10), otra empieza Bloque 2 (T12-T18) — y una tercera, si existe, dispara T11 el primer día sin esperar a nada.

---

## 9. Qué bloquea a qué

- **T04 (estructura física) bloquea todo lo demás** — ningún otro bloque tiene dónde colocar su código antes de que exista.
- **T07 (gate de Bloque 1) bloquea T19** — no tiene sentido montar CI sobre una reorganización de monorepo que todavía no se validó de extremo a extremo.
- **T18 (gate de Bloque 2) bloquea T19 y T22** — CI necesita la base de datos ya migrada para correr pruebas de integración reales; el logger de observabilidad necesita la nueva conexión para reportar su estado.
- **T11 NO bloquea nada del desarrollo** (ver §2) — es la excepción deliberada de esta sección, y la razón por la que aparece separada en el grafo de dependencias.
- **T25 (checklist final) bloquea T26** — y T26 bloquea, a su vez, el inicio real de EPIC-02 según el orden ya fijado en `docs/execution/04-orden-implementacion/secuencia-implementacion.md`.

---

## 10. Artefactos esperados al finalizar cada tarea

| Tarea | Artefacto |
|---|---|
| T01 | Confirmación explícita (sin cambios) de que el inventario coincide con la auditoría original |
| T02 | `turbo.json` en la raíz |
| T03 | `package.json` raíz con campo `workspaces` |
| T04 | Árbol de carpetas `apps/`, `modules/`, `packages/` con `package.json` mínimo en cada una |
| T05 | Código fuente existente reubicado en su destino final, sin cambios de lógica |
| T06 | `tsconfig.json`/`vite.config.ts`/`package.json` de cada paquete con imports resolviendo correctamente |
| T07 | Confirmación de `dev`/`build` funcionando — sin artefacto de archivo, es un resultado de ejecución verificado |
| T08 | Configuración de Husky (`.husky/`) |
| T09 | Configuración de lint-staged y Commitlint |
| T10 | Confirmación de bloqueo ante commit inválido — resultado de ejecución verificado |
| T11 | Instancia de PostgreSQL gestionado provisionada, con credenciales almacenadas fuera del repositorio |
| T12 | `drizzle.config.ts` actualizado + `packages/db/schema/` con el esquema existente reubicado |
| T13 | Migración SQL generada en el directorio de migraciones |
| T14 | Confirmación de migración aplicada y validada contra el flujo de auth — resultado de ejecución verificado |
| T15 | `packages/db` con conexión Postgres activa, sin referencias a `bun:sqlite` |
| T16 | Convención ULID/UUIDv7 documentada para su aplicación desde EPIC-02 |
| T17 | `.env.example` actualizado + esquema Zod de variables de entorno |
| T18 | Confirmación de `db:studio`/`db:generate`/`db:push` funcionando contra Postgres — resultado de ejecución verificado |
| T19 | Workflow de GitHub Actions (`.github/workflows/`) |
| T20 | Configuración de servicio de PostgreSQL dentro del workflow de CI |
| T21 | Confirmación de PR trivial en verde y PR rota bloqueada — resultado de ejecución verificado |
| T22 | Logger estructurado integrado en `apps/api` |
| T23 | Endpoint `/health` implementado |
| T24 | Confirmación de degradación controlada verificada — resultado de ejecución verificado |
| T25 | Checklist técnico y QA de este plan, completos |
| T26 | Campo "Estado" de EPIC-01 actualizado a "Implementada" en `docs/execution/01-product-backlog.md` |

---

## Siguiente paso

Con este plan aprobado, el siguiente paso es **T01**: confirmar la línea base del repositorio. A partir de ahí, cada tarea se ejecuta en el orden de §1 respetando §2 y §9 — sin volver a tomar ninguna decisión de arquitectura en el camino, porque ya están todas tomadas en `docs/architecture/` y `docs/execution/`.
