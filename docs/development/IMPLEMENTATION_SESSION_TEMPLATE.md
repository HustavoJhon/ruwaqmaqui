# Implementation Session — Plantilla

Una instancia de este documento por cada sesión de trabajo real (`docs/development/ENGINEERING_PLAYBOOK.md`, paso 7). Se documenta toda sesión, incluso las parciales o bloqueadas — el historial de "qué se intentó y no funcionó" tiene tanto valor como el de "qué se completó".

## Plantilla

```markdown
# Sesión · TXX — <título de la tarea>

**Fecha:** __/__/____
**Agente:** Claude
**Task Specification:** `docs/execution/09-task-specifications/TXX-*.md`
**Épica:** EPIC-XX
**Sesión anterior relacionada (si es un reintento tras rechazo):** enlace a la sesión previa

## Resumen de lo realizado
Descripción breve, en lenguaje claro, de qué se hizo en esta sesión.

## Archivos creados o modificados
| Archivo | Tipo de cambio | Nota |
|---|---|---|
| `ruta/al/archivo` | Creado / Modificado | — |

## Pruebas ejecutadas
| Prueba | Resultado | Nota |
|---|---|---|
| (unitaria/integración/manual, según "Estrategia de pruebas" de la Task Spec) | Pasó / Falló | — |

## Acceptance Criteria — verificación
Copiar cada criterio de la Task Spec y marcar su resultado real, no asumido.

- [ ] Criterio 1 — Verificado / No verificado / No aplica
- [ ] Criterio 2 — Verificado / No verificado / No aplica

## Validación manual realizada
Descripción de los pasos de "Validación manual" de la Task Spec, ejecutados realmente, con su resultado.

## Riesgos encontrados no previstos en la Task Spec
Cualquier riesgo real descubierto durante la implementación que la especificación original no anticipaba.

## Decisiones registradas
Enlace a cualquier entrada nueva de `DECISION_LOG_TEMPLATE.md` originada en esta sesión, si aplica. "Ninguna" si no aplica.

## Qué quedó pendiente
Lista explícita — nunca "nada", a menos que el Definition of Done completo de la tarea esté genuinamente cumplido al 100%.

## Próximo paso recomendado
Qué debería pasar después de esta sesión: enviar a revisión (OpenCode), continuar la implementación en una sesión siguiente, o escalar un bloqueo.

## Estado final de esta sesión
`Completada` / `Completada parcialmente` / `Bloqueada` — con motivo si no es "Completada".
```

## Reglas de uso

- Una sesión se cierra con un estado honesto — "Completada parcialmente" o "Bloqueada" no son resultados fallidos del proceso, son información necesaria para quien continúe el trabajo.
- Ninguna sesión se edita retroactivamente para "mejorar" su registro tras el hecho — si algo cambió después, se documenta en una sesión nueva que referencia a la anterior.
- El nombre de archivo sugerido para cada instancia real: `docs/development/sessions/TXX-<fecha>.md` (la carpeta `sessions/` se crea cuando exista la primera sesión real que documentar).

## Referencias cruzadas
- `docs/development/ENGINEERING_PLAYBOOK.md`
- `docs/development/WORKFLOW.md`
- `docs/development/CODE_REVIEW_CHECKLIST.md`
- `docs/development/PROGRESS_TRACKER.md` (se actualiza a partir de esta sesión)
