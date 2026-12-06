# T17 · Actualizar `.env.example` y el esquema Zod de variables de entorno

> **Nota (auditoría del 2026-12-05):** en la máquina de desarrollo actual no existe `.env` en la raíz, así que el «`.env` actual» del Contexto no se puede usar como referencia. Las variables se deducen del código: `DATABASE_URL`, `PORT`, `NODE_ENV`, `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` (lista `passThroughEnv` de `turbo.json`), más `TEST_DATABASE_URL` para las pruebas de integración (D8). Depende de T14b además de T15.

## Objetivo
Crear `.env.example` (inexistente hasta ahora, hallazgo ya señalado en la auditoría técnica original como fricción de onboarding) y un esquema Zod centralizado en `packages/config` que valide todas las variables de entorno al arranque, incluyendo la nueva `DATABASE_URL` de PostgreSQL.

## Contexto
El `.env` actual del proyecto solo contiene `DATABASE_URL=./data/sqlite.db`, `PORT=3000`, `NODE_ENV=development` — y nunca existió un `.env.example` versionado, pese a que `.gitignore` excluye `.env` correctamente. `docs/architecture/07-convenciones/nombres.md` ya fija la convención (`MAYUSCULA_CON_GUIONES_BAJOS`, prefijadas por módulo cuando aplica) y exige validación centralizada, "nunca leídas con `process.env.X` disperso por el código".

## Justificación
Sin `.env.example`, cualquier desarrollador nuevo (humano o agente) no tiene forma de saber qué variables necesita sin leer el código fuente completo — fricción de onboarding ya identificada. Sin el esquema Zod, un despliegue sin una variable requerida falla de forma ambigua en tiempo de ejecución en vez de fallar explícitamente al arranque.

## Entradas
- `.env` actual (no versionado, de referencia local).
- La nueva `DATABASE_URL` de PostgreSQL (formato de conexión, no el valor real).
- Convención ya fijada en `docs/architecture/07-convenciones/nombres.md`.

## Salidas esperadas
- `.env.example` versionado con todas las variables necesarias y valores de ejemplo no sensibles (`DATABASE_URL=postgres://user:password@localhost:5432/ruwaqmaqui`, `PORT=3000`, `NODE_ENV=development`).
- Esquema Zod en `packages/config` que valida todas las variables al arranque de `apps/api`, fallando explícitamente si falta alguna.

## Dependencias
- T15 completada (se conoce la forma final de `DATABASE_URL` para PostgreSQL).

## Archivos que probablemente serán creados o modificados
- `.env.example` (nuevo)
- `packages/config/src/env.ts` (o equivalente) con el esquema Zod
- `apps/api` (punto de arranque, invoca la validación del esquema antes de levantar el servidor)

## Riesgos específicos
- Riesgo ya señalado en el Implementation Plan (§3): que durante las pruebas de esta tarea se genere una cadena de conexión real y quede expuesta en `.env.example` o en algún commit — `.env.example` debe contener únicamente valores de ejemplo no funcionales, nunca una credencial real, ni siquiera de un entorno de prueba.

## Acceptance Criteria
- [ ] Given `apps/api`, when arranca sin una variable de entorno requerida definida, then falla explícitamente al inicio con un mensaje claro de qué variable falta — no falla de forma ambigua más adelante en tiempo de ejecución.
- [ ] Given `.env.example`, when se compara contra las variables realmente usadas en el código (`grep` de `process.env`/acceso al esquema), then no falta ninguna ni sobra ninguna.
- [ ] Given `.env.example`, when se inspecciona su contenido, then no contiene ningún valor real de credencial, solo ejemplos claramente no funcionales.

## Definition of Done
- `.env.example` versionado y completo.
- Esquema Zod validando el arranque de `apps/api`, con prueba negativa explícita (arranque sin una variable requerida) verificada.

## Estrategia de pruebas
Prueba unitaria o de integración simple: arrancar la aplicación con una variable de entorno requerida ausente y confirmar el fallo explícito y descriptivo.

## Validación manual
Eliminar temporalmente `DATABASE_URL` del entorno local, intentar arrancar `apps/api`, confirmar el mensaje de error explícito; restaurar la variable y confirmar arranque normal.

## Rollback
Eliminar `.env.example` y el esquema de validación — la aplicación vuelve a arrancar sin validación explícita de variables de entorno (regresión aceptable solo como rollback de emergencia, no como estado deseado).

## Artefactos esperados
`.env.example` versionado; esquema Zod de variables de entorno en `packages/config`, validando el arranque de la aplicación.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T17; §3, riesgo de exposición de secretos)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/07-convenciones/nombres.md` (variables de entorno)
