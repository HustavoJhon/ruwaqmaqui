# Definition of Done (transversal)

Aplica a toda User Story de este plan, además de sus criterios de aceptación específicos.

## Código

- [ ] Pasa `bun run lint` y `bun run typecheck` sin advertencias nuevas
- [ ] Pasa `bun run format` (Oxfmt) sin diferencias pendientes
- [ ] Incluye pruebas automatizadas para la lógica de negocio nueva (unitarias como mínimo; de integración si toca base de datos o un flujo completo)
- [ ] No introduce ningún `console.log` de depuración olvidado (regla ya presente en `oxlint.json`)
- [ ] Ninguna regla de negocio o invariante de `DOM §11` / `BIZ` queda validada solo en el cliente — toda regla crítica se valida también en el servidor

## Seguridad

- [ ] Ninguna acción sensible es accesible sin verificar el rol/permiso correspondiente (`EPIC-06`)
- [ ] Ningún secreto, clave o credencial queda en el código o en el historial de commits
- [ ] Las entradas de usuario se validan con el esquema Zod compartido, no solo en el formulario

## Trazabilidad

- [ ] La historia referencia explícitamente los documentos estratégicos que la originan (`07-trazabilidad/matriz-trazabilidad.md` actualizada si aplica)
- [ ] Si la historia reveló una inconsistencia entre documentos estratégicos, queda anotada en el propio archivo de la épica, no solo corregida en silencio

## Revisión

- [ ] Revisada por al menos otra persona (o, en equipos de una sola persona, revisada contra los checklists técnico y QA de la épica correspondiente antes de marcarse Hecha)
- [ ] El checklist técnico de la épica (ver cada archivo en `02-epicas/`) está completo
- [ ] El checklist QA de la épica está completo

## Documentación mínima

- [ ] Si la historia introduce una decisión de modelado nueva no prevista en los documentos estratégicos, queda registrada como nota en el archivo de la épica correspondiente
