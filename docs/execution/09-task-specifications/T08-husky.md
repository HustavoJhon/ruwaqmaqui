# T08 · Configurar Husky sobre los hooks de Git

## Objetivo
Instalar y configurar Husky para gestionar los hooks de Git del repositorio, como base sobre la cual T09 añadirá lint-staged y Commitlint.

## Contexto
El repositorio ya tiene Oxlint y Oxfmt configurados (`oxlint.json`, `.oxfmtrc.json`) y scripts `lint`/`format` funcionales, pero ningún hook de Git los ejecuta automáticamente antes de un commit — hoy un commit con lint roto puede llegar a GitHub sin obstáculo local, defecto ya señalado en la auditoría técnica original.

## Justificación
Es prerrequisito directo de T09 (lint-staged/Commitlint) y de T10 (su verificación). No depende de que T05-T07 estén cerrados — solo de que exista la estructura de workspace (T04) para que los comandos que Husky invocará (`turbo run lint`, etc.) tengan sentido.

## Entradas
- Repositorio Git existente con su carpeta `.git/`.
- Scripts `lint`/`format`/`typecheck` ya definidos (a nivel raíz o vía Turborepo tras T02).

## Salidas esperadas
- Carpeta `.husky/` con al menos el hook `pre-commit` configurado.
- `package.json` raíz con el script de preparación de Husky (`prepare`) para que se instale automáticamente tras `bun install` en cualquier máquina nueva.

## Dependencias
- T04 completada (puede correr en paralelo a T05-T07, según `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §8).

## Archivos que probablemente serán creados o modificados
- `.husky/pre-commit` (nuevo)
- `package.json` raíz (script `prepare`, dependencia de desarrollo `husky`)

## Riesgos específicos
- Configurar Husky sin el script `prepare` hace que el hook no se instale automáticamente para un desarrollador nuevo que clona el repositorio — debe verificarse explícitamente con una clonación limpia, no solo en la máquina donde se configuró originalmente.

## Acceptance Criteria
- [ ] Given una clonación nueva del repositorio, when se ejecuta `bun install`, then el hook `pre-commit` de Husky queda instalado automáticamente sin pasos manuales adicionales.
- [ ] Given el hook instalado, when se intenta hacer un commit, then el hook se ejecuta (aunque su contenido real de validación se complete en T09).

## Definition of Done
- Husky instalado y su hook `pre-commit` se activa en cualquier clonación nueva tras `bun install`.

## Estrategia de pruebas
No aplica prueba automatizada — la validación es la ejecución real del hook (completada formalmente en T10).

## Validación manual
Clonar el repositorio en un directorio temporal aislado, ejecutar `bun install`, confirmar la existencia de `.husky/pre-commit` y que un commit de prueba dispara el hook.

## Rollback
Eliminar `.husky/` y el script `prepare` de `package.json`; los commits vuelven a no tener ninguna validación local automática.

## Artefactos esperados
`.husky/pre-commit` funcional, activado automáticamente vía `bun install`.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T08; §8, paralelizable con T05-T07)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.2)
- Arquitectura: `docs/architecture/00-principios.md`
