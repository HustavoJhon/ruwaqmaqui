# T10 · Gate — verificar bloqueo de commit inválido

## Objetivo
Confirmar, con una prueba negativa explícita, que un commit con lint roto y un mensaje no convencional es bloqueado localmente por los hooks configurados en T08-T09 — no asumir que "está configurado" equivale a "funciona".

## Contexto
Segundo gate del Implementation Plan. No bloquea ninguna otra tarea de forma directa fuera de T25 (checklist final), pero es la única forma de saber si T08-T09 realmente cumplen su propósito.

## Justificación
Una configuración de hooks que nunca se probó contra un caso de fallo real es indistinguible, desde fuera, de una configuración rota — este gate existe para no arrastrar una falsa sensación de seguridad hasta que alguien descubra en producción que el hook nunca bloqueó nada (`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §3, riesgo ya señalado explícitamente).

## Entradas
- Hooks configurados en T08 y T09.

## Salidas esperadas
- Confirmación positiva de que un commit con violación de lint es bloqueado.
- Confirmación positiva de que un mensaje de commit no convencional es bloqueado.
- Si cualquiera de los dos no bloquea, T09 se considera no cerrada y se corrige antes de continuar.

## Dependencias
- T09 completada.

## Archivos que probablemente serán creados o modificados
Ninguno de forma permanente — se introduce una violación deliberada de forma temporal, se confirma el bloqueo, y se revierte sin dejar el archivo de prueba commiteado.

## Riesgos específicos
- Ejecutar la prueba y, ante un fallo del hook, usar `git commit --no-verify` para "avanzar igual" sin corregir la causa raíz — esto invalida por completo el propósito de T08-T09 y no debe hacerse bajo ninguna circunstancia dentro de este gate.

## Acceptance Criteria
- [ ] Given un archivo con una violación deliberada de Oxlint (ej. una comparación con `==` en vez de `===`, ya cubierta por la regla `eqeqeq` de `oxlint.json`), when se intenta commitear, then el commit es rechazado localmente, sin llegar a crearse.
- [ ] Given un mensaje de commit como `"cambios"` (no conforme a Conventional Commits), when se intenta commitear (incluso con el archivo ya corregido), then Commitlint lo rechaza.
- [ ] Given ambas correcciones aplicadas (archivo válido, mensaje conforme), when se intenta commitear, then el commit se completa sin fricción.

## Definition of Done
- Los tres criterios de aceptación verificados en una sesión real de terminal, no solo revisados en el código de configuración.

## Estrategia de pruebas
Prueba manual dirigida — no automatizada, dado que valida un comportamiento de Git local, no de la aplicación.

## Validación manual
1. Introducir `if (x == 1)` en un archivo TypeScript cualquiera del monorepo.
2. `git add` + intentar `git commit -m "cambios"` → debe fallar por lint.
3. Corregir a `x === 1`, reintentar con el mismo mensaje → debe fallar por Commitlint.
4. Corregir el mensaje a `fix: corrige comparación estricta` → debe permitir el commit.
5. Deshacer el commit de prueba (`git reset`) para no dejar cambios de prueba en el historial real.

## Rollback
No aplica en el sentido de revertir configuración — si el gate falla, se vuelve a T09 para corregir la configuración, no se elimina nada de T08.

## Artefactos esperados
Ninguno permanente — el artefacto es la confirmación verificada de que el flujo de pre-commit funciona en ambos sentidos (bloquea lo inválido, permite lo válido).

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T10; §3, riesgo de hooks no probados)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.2)
- Arquitectura: `docs/architecture/07-convenciones/nombres.md`
