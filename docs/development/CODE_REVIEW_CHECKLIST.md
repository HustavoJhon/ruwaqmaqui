# Code Review Checklist

El mismo checklist, usado dos veces por diseño: por Claude como auto-revisión (`ENGINEERING_PLAYBOOK.md`, paso 8) y por OpenCode como revisión independiente antes de aprobar (`WORKFLOW.md`). Ningún ítem se marca por impresión general — cada uno tiene una fuente verificable.

## Arquitectura

- [ ] El código vive en el módulo/paquete correcto según `docs/architecture/02-modulos/registro-modulos.md`.
- [ ] Respeta las cuatro capas del módulo (`domain/application/infrastructure/presentation`) — el dominio y la aplicación no importan Drizzle, Hono ni SDKs externos directamente (`docs/architecture/00-principios.md`, principio 2).
- [ ] No importa las capas internas de otro módulo — solo su `index.ts` público (`docs/architecture/01-repositorio/estructura-fisica.md`).
- [ ] Cualquier comunicación entre módulos usa eventos, salvo que esté en la lista explícita de excepciones síncronas (`docs/architecture/03-dependencias/dependencias-permitidas.md`).

## Contratos

- [ ] El cambio respeta el contrato público ya documentado en `docs/architecture/04-contratos/<módulo>.md` — Commands, Queries, tipos expuestos.
- [ ] Si el contrato realmente cambió, el archivo de contrato correspondiente se actualizó como parte del mismo trabajo, no como una tarea aparte olvidada.
- [ ] Todo evento nuevo o modificado está reflejado en `docs/architecture/05-eventos/catalogo-eventos.md` antes de implementarse, no después.
- [ ] Ningún cambio de contrato rompe a un consumidor conocido sin seguir `docs/architecture/10-versionado/versionado-contratos.md`.

## Tests

- [ ] El nivel de rigor de testing aplicado corresponde al exigido para ese módulo en `docs/architecture/08-testing/estrategia-por-modulo.md`.
- [ ] Cada invariante de negocio tocado (`DOM §11`) tiene al menos una prueba que confirme explícitamente que no puede violarse, no solo una prueba del camino feliz.
- [ ] Los Acceptance Criteria de la Task Spec están todos verificados con evidencia (ver `IMPLEMENTATION_SESSION_TEMPLATE.md`), no solo marcados de memoria.

## Lint

- [ ] `oxlint` y `oxfmt` pasan sin advertencias nuevas.
- [ ] El cambio pasó por lint-staged en el commit local (o, si es revisión de OpenCode, se re-verifica de forma independiente, no se asume).
- [ ] Ningún `console.log` de depuración olvidado.

## Performance

- [ ] Ninguna consulta nueva en un camino crítico (checkout, catálogo, autenticación) carece de índice adecuado.
- [ ] No se introdujo una dependencia pesada sin justificación explícita frente a las ya aceptadas en la Arquitectura Técnica.
- [ ] Si el cambio toca `apps/web` o `apps/site`, no incluye código de desarrollo (ej. devtools) en el bundle de producción sin guard de entorno.

## Seguridad

- [ ] Toda acción sensible pasa por `permissions-audit` (autorización) y queda registrada en su bitácora.
- [ ] Ninguna regla de negocio crítica se valida solo en el cliente — el servidor la valida también, con Zod.
- [ ] Ningún secreto, clave o credencial quedó en el código, en un archivo de configuración versionado, o en un mensaje de commit.
- [ ] CORS y demás configuración de seguridad de red no se relajaron como atajo para hacer pasar la tarea.

## Documentación

- [ ] Existe una `IMPLEMENTATION_SESSION_TEMPLATE.md` completa para este trabajo.
- [ ] Si hubo una decisión técnica no prevista, está registrada según `DECISION_LOG_TEMPLATE.md`.
- [ ] Si el contrato de un módulo cambió, `docs/architecture/04-contratos/<módulo>.md` refleja el estado real, no el original.
- [ ] `docs/development/PROGRESS_TRACKER.md` está listo para actualizarse tras esta tarea (OpenCode lo hace formalmente tras el push, según `WORKFLOW.md`).

## Regla de cierre

Una tarea no se considera terminada con ítems sin marcar en cualquiera de las siete categorías. Un ítem "No aplica" es una respuesta válida — un ítem sin verificar no lo es.

## Referencias cruzadas
- `docs/development/ENGINEERING_PLAYBOOK.md`
- `docs/development/WORKFLOW.md`
- `docs/execution/06-calidad/definition-of-done.md`, `checklist-tecnico-template.md`, `checklist-qa-template.md`
- `docs/architecture/00-principios.md`, `docs/architecture/03-dependencias/`, `docs/architecture/08-testing/`
