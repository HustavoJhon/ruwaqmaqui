# ADR-0006 · Separar el AC2 del gate T07 y dejar el flujo de autenticación como trabajo pendiente

**Estado:** Separación de AC2: Aceptada · T07a: Aceptada y ejecutada · Enmiendas a T12/T14: Aceptadas con modificaciones (2026-12-05, ver «Resolución») · D7 (PostgreSQL gestionado de T11): Aceptada el 2026-12-17 (D7.1–D7.8, ver «Resolución de D7»), provisión pendiente · CORS a EPIC-02 y Task Spec de autenticación de EPIC-02: Propuestas
**Fecha:** 2026-12-05
**Decisores:** Product owner (resolución de [Q-005](../../product/open-questions.md))
**Sustituye / precisa a:** AC2 de [`T07-gate-dev-build.md`](../../execution/09-task-specifications/T07-gate-dev-build.md)

## Contexto

El AC2 de T07 dice: _"Given ambos servicios corriendo, when se navega a la app web y se completa el flujo de login/registro existente (contra `apps/api`), then funciona igual que antes de la reorganización."_

En la [sesión 006](../../development/sessions/2026-12-05-session-006.md), y con más detalle en la sesión 007 (la que redacta este ADR), se comprobó que ese flujo **no ha funcionado nunca**. Todo lo que sigue viene del commit `3969eb5` y la reorganización no lo cambió:

1. **Formularios sin handler.** `/register` y `/login` no tienen `onSubmit` ni cliente de Better Auth, y son idénticos a los anteriores a T05.
2. **Enrutamiento de Hono.** `app.use("/api/**", cors())` junto con `app.on(["POST","GET"], "/api/auth/**", …)` deja **toda** ruta `/api/auth/*` en 404 con Hono 4.12.27. Otras rutas bajo `/api` sí se resolverían, pero hoy no existe ninguna.
3. **Esquema incompatible con Better Auth.** `createdAt`/`updatedAt` son `text`, `accounts` no tiene `password` y `sessions` no tiene `token`. El alta devuelve `FAILED_TO_CREATE_USER` (`TypeError: Binding expected string…`).
4. **No hay pruebas de integración** del flujo, ni ninguna suite automatizada (llega con T19–T21).

AC2 mezcla dos cosas que no son equivalentes:

- **Transporte:** la web carga en el navegador y habla con `apps/api` a través del proxy `/api`. Esto es lo que la reorganización podía romper y lo que el gate existe para proteger.
- **Funcionalidad de autenticación:** registro, login y persistencia. Esto nunca existió y construirlo corresponde a EPIC-02 y a T12–T14.

El texto actual de T07 **no permite** interpretarlo como solo transporte: exige expresamente completar el flujo. Por eso se hace una enmienda formal y no una reinterpretación.

## Decisión

1. **El AC2 de T07 se separa** en:
   - **AC2a (se queda en T07):** _Given ambos servicios en `bun run dev`, when la app web se carga en un navegador y se hace una petición a un endpoint real y operativo de `apps/api` a través del proxy `/api` de Vite, then responde con éxito (2xx) desde `apps/api`. Se demuestra también que la respuesta procede de `apps/api`: con la API detenida, el proxy devuelve un error._
   - **AC2b (sale de T07):** _registro, login y persistencia de usuario funcionan con Better Auth._ Pasa a la tarea de autenticación propuesta más abajo. **No se considera cumplido ni equivalente a AC2a.**
2. **No se acepta la "equivalencia con el estado previo" como aprobación de AC2.** Un flujo roto antes y después no demuestra nada sobre la reorganización. Darlo por pasado ocultaría tres defectos reales.
3. **T07 sigue abierta** mientras AC2a no se verifique con un endpoint que funcione. Hoy **no se puede verificar**: no hay ningún endpoint operativo bajo `/api`, todos responden 404, y `/health` (T23) se servirá fuera de `/api`, así que no pasaría por el proxy.
4. La forma más pequeña de desbloquear AC2a es la Task Spec propuesta [**T07a**](../../execution/09-task-specifications/T07a-corregir-ruta-api-auth.md). Cambia **solo** el patrón de la ruta (`/api/auth/**` → `/api/auth/*`), con lo que `GET /api/auth/ok` (Better Auth, sin base de datos ni sesión) queda operativo. **No toca CORS** ni implementa autenticación. Se queda en EPIC-01 porque EPIC-02 depende de EPIC-01: dejarla en EPIC-02 bloquearía T07 para siempre.
5. **La autenticación funcional queda visiblemente pendiente** y repartida así (propuesta):

   | Bloqueo                                               | Dónde va                                                                                                            | Motivo                                                                                                                                                   |
   | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Patrón de ruta de Hono                                | **T07a** (EPIC-01)                                                                                                  | Desbloquea AC2a. Es enrutamiento, no lógica de autenticación                                                                                             |
   | CORS (`cors()` con el patrón `/api/**`)               | **EPIC-02, US-02.2.1**                                                                                              | Hoy el middleware **no se ejecuta**: no hay `Access-Control-Allow-Origin`. Corregir solo el patrón abriría CORS a `*`. Va junto con la lista de orígenes |
   | Esquema compatible con Better Auth                    | **T12** (enmienda propuesta)                                                                                        | T12 ya reescribe el esquema para PostgreSQL. Hacerlo compatible en ese momento evita una segunda migración                                               |
   | Validación de registro y login sobre PostgreSQL       | **T14** (enmienda propuesta)                                                                                        | Su AC2/AC3 repite la premisa falsa ("igual que sobre SQLite") y espera un correo de verificación que nunca se configuró                                  |
   | Formularios, cliente de auth y pruebas de integración | **Task Spec nueva de EPIC-02** (`US-02.1.1` + `US-02.1.3`), que se escribe con el plan de implementación de EPIC-02 | Es funcionalidad de producto nueva y depende del esquema de T12–T14                                                                                      |

## Alternativas consideradas

- **Aceptar AC2 por equivalencia con el estado previo.** Se descarta: el gate no verificaría nada y la deuda quedaría oculta.
- **Corregir ahora todo el flujo dentro de T07.** Se descarta: supondría implementar EPIC-02 y T12–T14 dentro de un gate de verificación.
- **Cambiar el middleware a `"/api/*"`.** Se descarta como arreglo de T07: activaría `cors()` sin argumentos, es decir, `Access-Control-Allow-Origin: *`, lo contrario de US-02.2.1.
- **Añadir un endpoint nuevo (`/api/ping`).** Se descarta: es superficie nueva sin Task Spec. Además, `/api/auth/ok` ya existe y basta con hacerlo alcanzable.
- **Verificar AC2a solo con el transporte** (el 404 de Hono a través del proxy). Se descarta como criterio de cierre: no es un endpoint operativo. Queda registrado como evidencia parcial.

## Consecuencias

- T07 pasa de "bloqueada por una decisión" a "bloqueada por T07a": AC1 ✅, AC2a ⬜, AC3 ✅. T08 en adelante siguen sin empezar, como manda el plan.
- La sesión 004 calificó el `cors()` sin argumentos como "riesgo de seguridad real en el código actual". La evidencia de la sesión 007 lo matiza: hoy el middleware no se ejecuta. El riesgo es **latente**: aparece en cuanto alguien corrija el patrón sin restringir orígenes.
- Las enmiendas a T12 y T14 **no se aplican** en este ADR. Se aplicarán cuando el product owner las apruebe, al preparar esas tareas.

## Documentos afectados

- [`T07-gate-dev-build.md`](../../execution/09-task-specifications/T07-gate-dev-build.md): sección "Enmienda formal (ADR-0006)". El texto original de AC2 se conserva.
- [`T07a-corregir-ruta-api-auth.md`](../../execution/09-task-specifications/T07a-corregir-ruta-api-auth.md): nueva, en estado Propuesta.
- [`open-questions.md`](../../product/open-questions.md): Q-005 resuelta.
- [`PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md): estado de T07 y T07a.

## Resolución de las enmiendas a T12 y T14 (2026-12-05)

El product owner aprobó las decisiones D1–D8 de la auditoría [`EPIC-01-bloque-2-auditoria-postgresql.md`](../../execution/08-implementation-plans/EPIC-01-bloque-2-auditoria-postgresql.md). Las decisiones anteriores de este ADR no cambian.

| #   | Decisión aprobada                                                                                                                                                                                                                                                                             | Aplicada en                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| D1  | **Enmienda a T12, con modificaciones:** esquema PostgreSQL compatible con la versión **instalada** de Better Auth, escrito a mano con `pg-core`, más una prueba automatizada que lo compara con `getAuthTables()`                                                                             | T12                              |
| D2  | **Enmienda a T14, con modificaciones:** T14 se divide en **T14a** (aplicar la migración, antes de T15) y **T14b** (registro y login por HTTP sobre PostgreSQL, después de T15). Sin correo de verificación ni paridad con SQLite                                                              | T14, T15, T18                    |
| D3  | Esquema en `packages/db/schema/identity.ts`; migraciones en `packages/db/migrations/`; la carpeta `drizzle/` se retira del árbol y su historial queda en Git                                                                                                                                  | T12, T13                         |
| D4  | Driver `postgres` (postgres.js), declarado en `packages/db`                                                                                                                                                                                                                                   | T15 (y `drizzle-kit` desde T14a) |
| D5  | Compose independiente con `postgres:18-alpine`; el `docker-compose.yml` existente no se modifica. _(2026-12-16: `docker-compose.yml` se corrigió en la preparación de T25, [sesión 033](../../development/sessions/2026-12-16-session-033.md); `compose.dev.yml` sigue siendo la base local)_ | T14a                             |
| D6  | Script `db:migrate` como mecanismo versionado para aplicar migraciones; `db:push` nunca con datos reales                                                                                                                                                                                      | T13, T18                         |
| D7  | **Aplazada, no rechazada:** proveedor gestionado, región y cuenta de T11. No bloquea el desarrollo local. _(2026-12-17: resuelta, ver «Resolución de D7»)_                                                                                                                                    | T11                              |
| D8  | `bun test`. Las pruebas de integración se omiten en local si no hay URL de base de datos de prueba; CI debe exigirla y ejecutarlas todas                                                                                                                                                      | T12–T18, T20                     |

Siguen **propuestas**, sin aprobar: CORS en EPIC-02 (US-02.2.1) y la Task Spec de EPIC-02 para formularios, cliente de autenticación y pruebas de integración web.

## Resolución de D7: PostgreSQL gestionado para T11 (2026-12-17)

El product owner aprobó las decisiones D7.1–D7.8 de la [propuesta de T11](../../execution/08-implementation-plans/T11-propuesta-postgresql-gestionado.md) (§5), es decir, la vía A del §6. Registro: [sesión 034](../../development/sessions/2026-12-17-session-034.md). Las decisiones anteriores de este ADR no cambian.

| #    | Decisión aprobada                                                                                                                                                                                                                                        | Aplicada en |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| D7.1 | **Proveedor:** Neon                                                                                                                                                                                                                                      | T11         |
| D7.2 | **Región:** `aws-sa-east-1` (São Paulo), **provisional** hasta decidir el hosting de la API. La API y la base deben quedar en la misma región. En Neon la región de un proyecto no se cambia: si cambia, hace falta un proyecto nuevo y migrar los datos | T11         |
| D7.3 | **Plan:** gratuito (Free) para staging. Plan de pago (Launch) **antes** de guardar datos reales                                                                                                                                                          | T11         |
| D7.4 | **Titularidad:** cuenta propia del product owner u organizacional, con 2FA y un segundo administrador                                                                                                                                                    | T11         |
| D7.5 | **Coste máximo:** 25 USD/mes                                                                                                                                                                                                                             | T11         |
| D7.6 | **Backups**, la política propuesta. Staging: historial de restauración de 1 día y un snapshot manual antes de cada migración. Antes de producción: historial de 7 días, snapshots programados y un ensayo de restauración documentado                    | T11         |
| D7.7 | **Secreto:** `DATABASE_URL` solo en variables de entorno o en gestores de secretos autorizados (configuración del hosting de la API; secreto de GitHub del entorno `staging` si hace falta). **Nunca** en archivos ni en Vercel                          | T11, T17    |
| D7.8 | **Alcance:** solo staging. Producción queda fuera de T11                                                                                                                                                                                                 | T11         |

**Precisiones al registrar:**

- **D7.4** amplía la propuesta, que pedía una cuenta «no personal de quien desarrolla». Se registra el texto aprobado.
- **D7.5** fija el tope en 25 USD/mes en cualquier plan. En Free el coste es 0.
- **D7.6 en el plan Free:** según la propuesta, Free solo permite restaurar las últimas 6 h y tiene un snapshot manual **[V, 14/12/2026]**. El historial de 1 día exige Launch. Mientras staging siga en Free, el snapshot manual antes de cada migración es la única copia, y no se guardan datos que no se puedan perder (D7.3).

**Aprobado no significa ejecutado.** T11 sigue abierta y sus AC sin cumplir. Queda pendiente, y es manual (lo hace el propietario de la cuenta; ningún agente crea cuentas ni maneja credenciales):

1. crear la cuenta y el proyecto de Neon;
2. provisionar PostgreSQL 18 en la región aprobada;
3. obtener `DATABASE_URL` y guardarla fuera del repositorio;
4. verificar la versión, TLS (`sslmode=require`) y las sentencias preparadas con la conexión directa;
5. aplicar `db:migrate`;
6. comprobar `/health` contra la instancia.

T25 sigue bloqueada.

## Preguntas abiertas

- ~~Aprobar T07a para ejecutarla.~~ Aprobada y ejecutada (sesión 008).
- ~~Aprobar las enmiendas propuestas a T12 y T14 cuando se preparen esas tareas.~~ Resuelto el 2026-12-05 (ver «Resolución»).
- ~~Decidir D7 (proveedor, región y cuenta de T11).~~ Resuelto el 2026-12-17 (ver «Resolución de D7»).
- Aprobar CORS en EPIC-02 y la Task Spec de autenticación web de EPIC-02.
