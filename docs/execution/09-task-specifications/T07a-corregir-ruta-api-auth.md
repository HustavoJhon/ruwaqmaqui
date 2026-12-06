# T07a · Corregir el patrón de ruta `/api/auth/**` para que `apps/api` exponga un endpoint operativo

> **Estado de la especificación: Aprobada** por el product owner el 2026-12-05 (propuesta original en `8f86e81`, sin cambios de alcance), conforme a [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md). Ejecutada en la [sesión 008](../../development/sessions/2026-12-05-session-008.md). El estado de ejecución solo se lleva en [`PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md).

## Objetivo

Que las rutas `/api/auth/*` de `apps/api` lleguen al handler de Better Auth, para que el AC2a enmendado de T07 se pueda verificar con un endpoint real y operativo (`GET /api/auth/ok`) a través del proxy `/api` de Vite.

## Contexto

`apps/api/src/main.ts` registra `app.use("/api/**", cors())` y `app.on(["POST", "GET"], "/api/auth/**", …)`. Con Hono 4.12.27, esa combinación deja todas las rutas `/api/auth/*` en 404 (sesión 007, prueba aislada). El defecto existe desde `3969eb5` y la reorganización no lo cambió. Comprobado en una prueba aislada:

| `use` (CORS) | `on` (auth)    | `GET /api/auth/ok`  | `Access-Control-Allow-Origin` para un origen ajeno |
| ------------ | -------------- | ------------------- | -------------------------------------------------- |
| `/api/**`    | `/api/auth/**` | 404 (estado actual) | ausente                                            |
| `/api/**`    | `/api/auth/*`  | **200**             | **ausente** (sin cambio de CORS)                   |
| `/api/*`     | `/api/auth/*`  | 200                 | `*` (CORS abierto: **no** se debe hacer aquí)      |

## Justificación

Es el cambio más pequeño que deja verificable el AC2a de T07 sin implementar autenticación, sin añadir endpoints y sin cambiar CORS. Pertenece a EPIC-01 porque EPIC-02 depende de EPIC-01: si se dejara en EPIC-02, T07 quedaría bloqueada para siempre.

## Entradas

- `apps/api/src/main.ts` en su estado actual.
- ADR-0006.

## Salidas esperadas

- La ruta de auth registrada con `"/api/auth/*"`. El middleware `app.use("/api/**", cors())` **no se toca**.
- Una prueba automatizada mínima con `bun test` sobre el `fetch` exportado por `apps/api`: `GET /api/auth/ok` → 200, y ausencia de `Access-Control-Allow-Origin` ante un origen ajeno (no hay regresión de CORS).

## Dependencias

- T06 completada. Desbloquea el cierre de T07.

## Fuera de alcance (explícito)

- CORS: lista de orígenes, cambio del patrón del middleware (EPIC-02, US-02.2.1).
- Esquema compatible con Better Auth (T12, enmienda propuesta en ADR-0006).
- Registro y login funcionales, formularios, cliente de auth (Task Spec futura de EPIC-02).
- Endpoint `/health` (T23).

## Archivos que probablemente serán creados o modificados

- `apps/api/src/main.ts` (una línea).
- Un archivo de prueba en `apps/api` y, si hace falta, el script `test` de su `package.json`.

## Riesgos específicos

- **Activar CORS abierto sin querer** al "arreglar" también el middleware. Mitigación: la prueba de ausencia de `Access-Control-Allow-Origin` forma parte de los AC.
- **Exponer endpoints de Better Auth que fallan** (`sign-up/email` responde 422 por el esquema). No es una regresión: es el comportamiento previsto del código original, que hoy queda oculto por el 404. Debe documentarse en la sesión.

## Acceptance Criteria

- [ ] Given `bun run dev`, when se solicita `GET http://localhost:5173/api/auth/ok`, then responde `200` con `{"ok":true}`, procedente de `apps/api`.
- [ ] Given una petición a `/api/auth/ok` con `Origin` de un dominio ajeno, when se procesa, then la respuesta **no** incluye `Access-Control-Allow-Origin` (CORS igual que antes de la tarea).
- [ ] Given `bun test` en `apps/api`, then las dos comprobaciones anteriores pasan de forma automatizada.

## Definition of Done

- AC verificados y registrados en una sesión. `typecheck`, `lint` y `build` siguen pasando.

## Validación manual

1. `bun run dev` y `curl -i http://localhost:5173/api/auth/ok`.
2. Detener `apps/api` y comprobar que el proxy responde con un error (502).
3. Con esto se ejecuta la verificación del AC2a de T07.

## Rollback

Revertir el commit (una línea más la prueba).

## Referencias cruzadas

- [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md)
- [`T07-gate-dev-build.md`](T07-gate-dev-build.md)
- `docs/execution/02-epicas/EPIC-02-identity-access.md` (US-02.2.1, fuera de alcance aquí)
