# T02 · Instalar y configurar Turborepo

## Objetivo
Instalar Turborepo como dependencia de desarrollo en la raíz del repositorio y crear `turbo.json` definiendo las tareas base `build`, `lint`, `typecheck`, `test`, `dev`, sin caché remota ni configuración avanzada todavía.

## Contexto
El repositorio hoy no tiene ningún orquestador de monorepo — es un único `package.json` con scripts planos. `docs/architecture/00-principios.md` fija Turborepo + workspaces de Bun como la decisión ya tomada (no a discutir en esta tarea).

## Justificación
Turborepo es prerrequisito de todo lo que sigue: sin él, no hay forma de limitar `lint`/`typecheck`/`test`/`build` a los paquetes afectados (`ARQ §12`), y T04-T26 asumen su existencia para poder ejecutarse de forma incremental una vez el monorepo tenga más de un paquete.

## Entradas
- `package.json` raíz actual.
- Scripts ya existentes (`dev`, `build`, `lint`, `typecheck`, `format`) que `turbo.json` debe orquestar, no reemplazar.

## Salidas esperadas
- `turbo.json` en la raíz con al menos las tareas `build`, `lint`, `typecheck`, `test`, `dev` definidas.
- Turborepo instalado como `devDependency` en `package.json` raíz.

## Dependencias
- T01 (confirmar línea base) completada.

## Archivos que probablemente serán creados o modificados
- `turbo.json` (nuevo)
- `package.json` raíz (añade `devDependency` de `turbo`, posiblemente ajusta scripts para invocar `turbo run <tarea>`)
- `bun.lock` (actualizado por la instalación)

## Riesgos específicos
- Definir `turbo.json` con supuestos de caché agresivos antes de que existan múltiples paquetes reales puede ocultar errores de configuración hasta T04, cuando ya haya más de un paquete para probar. Mitigación: mantener la configuración de caché mínima en esta tarea, sin optimizar prematuramente.

## Acceptance Criteria
- [ ] Given `turbo.json` creado, when se ejecuta `bunx turbo run build` sobre el `package.json` raíz actual (todavía sin monorepo real), then el comando se ejecuta sin error de configuración, aunque solo haya un paquete.
- [ ] Given el archivo `turbo.json`, when se inspecciona, then define explícitamente las 5 tareas mínimas (`build`, `lint`, `typecheck`, `test`, `dev`) con sus dependencias de tarea (`dependsOn`) según corresponda (ej. `build` depende de `^build`).

## Definition of Done
- `turbo.json` versionado en el repositorio.
- `bunx turbo run lint`, `bunx turbo run typecheck` y `bunx turbo run build` ejecutan correctamente sobre el estado actual del repositorio (previo a T04).

## Estrategia de pruebas
No aplica prueba automatizada dedicada — la validación es la ejecución exitosa de los comandos de Turborepo listados en Acceptance Criteria.

## Validación manual
Ejecutar `bunx turbo run build --dry-run` y revisar que el grafo de tareas mostrado es coherente con los scripts existentes.

## Rollback
Eliminar `turbo.json` y revertir la entrada de `devDependency` en `package.json`; el proyecto vuelve a funcionar exactamente como antes de esta tarea, dado que no se modifica ningún script existente de forma destructiva.

## Artefactos esperados
`turbo.json` funcional en la raíz del repositorio.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T02)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/00-principios.md` (principio 1), `docs/architecture/01-repositorio/estructura-fisica.md`
