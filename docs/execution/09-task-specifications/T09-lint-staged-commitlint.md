# T09 · Configurar lint-staged y Commitlint

## Objetivo
Configurar lint-staged (ejecutando Oxlint y Oxfmt solo sobre los archivos en stage) y Commitlint (validando Conventional Commits) sobre el hook `pre-commit`/`commit-msg` de Husky ya instalado en T08.

## Contexto
Oxlint (`oxlint.json`) y Oxfmt (`.oxfmtrc.json`) ya existen y son las herramientas ya decididas (`docs/architecture/00-principios.md`, principio 7, y `ARQ` de la serie estratégica) — esta tarea no las reemplaza, las conecta al flujo de commit. Conventional Commits ya es la convención asumida en `docs/architecture/07-convenciones/nombres.md`.

## Justificación
Sin lint-staged, el hook de Husky de T08 está instalado pero vacío de contenido real. Sin Commitlint, el historial de commits no tiene ninguna disciplina automática de formato — ambos son necesarios para que T10 tenga algo real que verificar.

## Entradas
- `.husky/pre-commit` de T08.
- `oxlint.json`, `.oxfmtrc.json` ya existentes en el repositorio.

## Salidas esperadas
- lint-staged configurado (`lint-staged` en `package.json` o `.lintstagedrc`) ejecutando Oxlint y Oxfmt solo sobre archivos modificados.
- Commitlint configurado con la convención Conventional Commits, enganchado al hook `commit-msg`.

## Dependencias
- T08 completada.

## Archivos que probablemente serán creados o modificados
- `package.json` raíz (dependencias `lint-staged`, `@commitlint/cli`, `@commitlint/config-conventional`; configuración de `lint-staged`)
- `commitlint.config.js` o `commitlint.config.ts` (nuevo)
- `.husky/pre-commit` (invoca `lint-staged`)
- `.husky/commit-msg` (nuevo, invoca `commitlint`)

## Riesgos específicos
- Configurar lint-staged para correr sobre todo el repositorio en vez de solo los archivos en stage haría que cada commit tarde más de lo razonable y desalentaría su uso — verificar explícitamente que solo toca archivos modificados.
- Un `commitlint.config` demasiado estricto para el estilo de mensajes que el equipo ya usa puede generar fricción inmediata — usar la configuración estándar `@commitlint/config-conventional` sin personalización adicional en esta tarea (mantener alcance mínimo).

## Acceptance Criteria
- [ ] Given un archivo modificado con una violación de Oxlint, when se intenta commitear, then lint-staged bloquea el commit mostrando el error específico de ese archivo.
- [ ] Given un archivo modificado sin violaciones, when se intenta commitear, then lint-staged lo formatea (Oxfmt) automáticamente si hace falta y permite el commit.
- [ ] Given un mensaje de commit que no sigue Conventional Commits, when se intenta commitear, then Commitlint lo rechaza con un mensaje explicando el formato esperado.

## Definition of Done
- lint-staged y Commitlint activos y verificados con al menos un caso positivo y un caso negativo cada uno (verificación formal completa en T10).

## Estrategia de pruebas
No aplica prueba automatizada de CI para esta tarea — la validación es funcional, ejecutada localmente (formalizada en T10 como gate).

## Validación manual
Modificar un archivo introduciendo una violación de Oxlint deliberada, intentar commitear, confirmar el bloqueo; luego corregirlo y confirmar que un mensaje de commit no convencional (`"arreglos varios"`) es rechazado por Commitlint.

## Rollback
Eliminar la configuración de lint-staged y Commitlint y los hooks asociados; Husky (T08) queda instalado pero sin validaciones activas.

## Artefactos esperados
Configuración de lint-staged y Commitlint, ambas activas sobre los hooks de Husky.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T09)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.2)
- Arquitectura: `docs/architecture/07-convenciones/nombres.md` (Conventional Commits)
