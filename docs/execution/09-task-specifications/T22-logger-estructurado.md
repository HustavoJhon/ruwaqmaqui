# T22 · Añadir logger estructurado en `apps/api`

## Objetivo
Reemplazar los `console.log` sueltos del servidor (incluyendo el de arranque ya presente en `src/server/index.ts`, marcado con `// eslint-disable-next-line no-console` en el código original) por un logger estructurado en formato JSON.

## Contexto
El servidor actual solo tiene un `console.log` de arranque (`Server running on http://localhost:${port}`), con una supresión explícita de la regla de lint `no-console` (que en `oxlint.json` está configurada como `"warn"`, no `"error"`). No hay ningún logging de errores no controlados ni de eventos operativos — hallazgo ya señalado en la Arquitectura Técnica (`ARQ §15`) y en la auditoría original.

## Justificación
Sin logs estructurados, cualquier incidente en producción se depura a ciegas. Es prerrequisito directo de T23 (el health check necesita poder registrar el estado de sus dependencias de forma consistente) y de toda la observabilidad futura del proyecto (`ARQ §15`, OpenTelemetry desde Fase 0 según la arquitectura, aunque la instrumentación completa de OTel es de una fase posterior — esta tarea cubre solo el logging estructurado mínimo de EPIC-01).

## Entradas
- `apps/api` (post-T05/T15, con conexión a PostgreSQL ya funcional).
- Regla `no-console` ya presente en `oxlint.json`.

## Salidas esperadas
- Un logger estructurado (librería ligera compatible con Bun, a elegir en el momento de implementación) integrado en `apps/api`.
- Todo `console.log`/`console.error` reemplazado por llamadas al logger, con el arranque del servidor y cualquier error no controlado registrados en formato JSON.

## Dependencias
- T05 completada (código en `apps/api`) y T15 completada (conexión a Postgres disponible para que el logger pueda, más adelante, reportar su estado en T23).

## Archivos que probablemente serán creados o modificados
- `apps/api/src/main.ts` (o equivalente) — reemplazo del `console.log` de arranque
- Nuevo módulo de logging, posiblemente en `packages/core` si se decide compartirlo entre `apps/api` y futuros módulos, o local a `apps/api` si se mantiene acotado (decisión de implementación menor, no arquitectónica — no introduce un nuevo package sin haberlo evaluado contra `docs/architecture/01-repositorio/estructura-fisica.md`)

## Riesgos específicos
- Introducir un logger sin estructura consistente de campos (por ejemplo, un mensaje de texto libre en vez de un objeto JSON con campos nombrados) reduce el valor de "estructurado" a solo "más verboso" — verificar explícitamente que la salida es JSON parseable, no solo texto con más contexto.

## Acceptance Criteria
- [ ] Given `apps/api` arrancando, when se observa su salida, then el mensaje de arranque es un objeto JSON estructurado (no texto plano), sin necesidad de la supresión de lint `no-console` que existía antes.
- [ ] Given un error no controlado en el servidor, when ocurre, then se registra en el mismo formato estructurado, con suficiente contexto para depurarlo (tipo de error, momento, request asociada si aplica).
- [ ] Given el código completo de `apps/api`, when se busca `console.log`/`console.error` directo, then no queda ninguna ocurrencia fuera del propio logger.

## Definition of Done
- Ningún `console.log`/`console.error` suelto en `apps/api`.
- Logger estructurado funcional, verificado con al menos un caso de arranque y un caso de error simulado.

## Estrategia de pruebas
Prueba manual/unitaria simple: forzar un error controlado en un entorno de prueba y confirmar que se registra correctamente en formato estructurado.

## Validación manual
Arrancar `apps/api` y confirmar visualmente que la salida es JSON; provocar un error deliberado (ej. desconectar la base de datos) y confirmar que se registra con el mismo formato.

## Rollback
Revertir a los `console.log` originales — regresión aceptable solo como rollback de emergencia, no como estado deseado, dado que reintroduce el hallazgo ya señalado en la auditoría original.

## Artefactos esperados
Logger estructurado integrado en `apps/api`, sin residuos de `console.log`/`console.error` sueltos.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T22; §9, depende de T05 y T15)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.4.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md` (paquetes vs. módulos)
