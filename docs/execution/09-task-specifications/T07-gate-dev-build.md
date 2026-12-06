# T07 · Gate — verificar `dev` y `build` end-to-end tras la reorganización

## Objetivo
Confirmar que `bun run dev` y `bun run build` funcionan de extremo a extremo después de la reorganización del monorepo (T02-T06), antes de permitir que cualquier otro bloque de EPIC-01 continúe.

## Contexto
Este es el primer gate explícito del Implementation Plan. Bloquea T19 (CI) y forma parte de las precondiciones de T25 (checklist final). No es una tarea de implementación — es una tarea de verificación con autoridad para detener el plan si falla.

## Justificación
La reubicación mecánica de T05 y el ajuste de configuración de T06 son, por naturaleza, propensos a errores silenciosos (un import que compila pero apunta a la ubicación equivocada, un proxy mal configurado). Este gate existe específicamente para no arrastrar esos defectos al resto del plan (`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §3, primer riesgo listado).

## Entradas
- Estado del monorepo tras T06.

## Salidas esperadas
- Confirmación positiva de que `apps/api` y `apps/web` arrancan en modo desarrollo simultáneamente y sirven contenido correctamente.
- Confirmación positiva de que el build de producción completa sin error.
- Si algo falla, T08 en adelante **no comienza** hasta resolverlo — el plan no avanza con un gate en rojo.

## Dependencias
- T06 completada.

## Archivos que probablemente serán creados o modificados
Ninguno — es una tarea de verificación pura. Si se encuentran defectos, su corrección se realiza como ajuste a los artefactos de T05/T06, no como una tarea nueva.

## Riesgos específicos
- Dar este gate por "pasado" con una verificación superficial (solo mirar que no haya errores en consola, sin probar una interacción real) — mitigación: la validación manual exige una interacción real de extremo a extremo, no solo ausencia de errores de arranque.

## Acceptance Criteria
- [ ] Given el monorepo reorganizado, when se ejecuta `bun run dev`, then `apps/api` y `apps/web` arrancan sin error.
- [ ] Given ambos servicios corriendo, when se navega a la app web y se completa el flujo de login/registro existente (contra `apps/api`), then funciona igual que antes de la reorganización.
- [ ] Given el monorepo reorganizado, when se ejecuta `bun run build`, then el build completa sin error y genera el artefacto de producción esperado (`apps/web` compilado, `apps/api` listo para ejecutarse).

## Enmienda formal del AC2 ([ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md), 2026-12-05)

El AC2 de arriba se conserva tal como estaba, como registro histórico. **Ya no es el criterio vigente**: lo sustituyen los dos siguientes, porque el flujo de login/registro que nombra no ha funcionado nunca (formularios sin handler, `/api/auth/*` en 404, esquema incompatible con Better Auth, todo desde `3969eb5`). Resolución de [Q-005](../../product/open-questions.md).

- [ ] **AC2a (vigente en T07):** Given ambos servicios en `bun run dev`, when la app web se carga en un navegador y se hace una petición a un endpoint real y operativo de `apps/api` a través del proxy `/api` de Vite, then responde con éxito (2xx) desde `apps/api`. Además, con `apps/api` detenida, el proxy responde con un error, lo que demuestra que la respuesta procedía de la API.
- **AC2b (fuera de T07):** registro, login y persistencia de usuario con Better Auth. Se trasladan a T12/T14 (esquema, enmienda propuesta) y a una Task Spec de EPIC-02 (formularios, cliente y pruebas de integración). AC2b **no** se considera cumplido ni equivalente a AC2a.

Hoy AC2a no se puede verificar porque no hay ningún endpoint operativo bajo `/api`. Se desbloquea con [T07a](T07a-corregir-ruta-api-auth.md) (Propuesta). El Definition of Done de abajo se lee con AC2a en lugar de AC2.

## Definition of Done
- Ambos criterios de aceptación verificados explícitamente, no asumidos.
- Ninguna regresión de comportamiento respecto al estado del repositorio antes de EPIC-01.

## Estrategia de pruebas
Prueba manual de humo end-to-end (no hay todavía suite automatizada — eso llega con T19-T21). Si el equipo dispone de tiempo, se recomienda ya en esta tarea dejar un primer test de humo automatizado como base para T19, aunque no es obligatorio para cerrar T07 en sí.

## Validación manual
1. `bun run dev` desde la raíz.
2. Verificar que `apps/web` carga en el navegador.
3. Completar un registro de cuenta y un login contra `apps/api`.
4. Detener `dev`, ejecutar `bun run build`, confirmar ausencia de errores.

## Rollback
Si el gate falla de forma irrecuperable en un tiempo razonable, revertir T05 y T06 a su estado anterior y reevaluar el enfoque de reubicación antes de reintentar — no se avanza a T08 con este gate en rojo bajo ninguna circunstancia.

## Artefactos esperados
Ninguno nuevo — el artefacto de esta tarea es la confirmación verificada de que el sistema funciona igual que antes de la reorganización.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T07; §2, gate antes de T19; §9)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`
