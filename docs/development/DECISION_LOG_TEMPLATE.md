# Decision Log — Plantilla

Para decisiones técnicas de **implementación** (elección de una librería concreta, un patrón de código local, un ajuste operativo) descubiertas durante el trabajo real, que no estaban explícitas en la documentación existente pero tampoco contradicen nada de ella.

## Qué NO es este documento

Este log **no** es una vía para modificar los documentos constitucionales (los cinco documentos estratégicos, congelados v1.0), ni los contratos de `docs/architecture/04-contratos/`, ni el alcance de `docs/execution/`. Si una decisión de implementación entra en conflicto real con un principio, invariante o contrato ya establecido, **no se resuelve aquí** — se detiene el trabajo y se escala (`docs/development/ENGINEERING_PLAYBOOK.md`, regla 5), porque eso requeriría cambiar una fuente de verdad congelada, no registrar una decisión menor.

Ejemplo de lo que sí corresponde aquí: "qué librería concreta de generación de ULID se usó en `packages/core`" (T16 lo dejaba abierto a "una librería ligera compatible con Bun, a elegir en el momento de implementación").
Ejemplo de lo que NO corresponde aquí: "decidimos que Donations sí se puede modelar como un Order" — eso contradice un invariante ya fijado (`DOM §11`) y no es una decisión de implementación, es una violación que debe escalarse, no registrarse como si fuera válida.

## Plantilla

Copiar este bloque por cada decisión nueva, numerada de forma secuencial (`DEC-001`, `DEC-002`, ...).

```markdown
## DEC-XXX · <título corto de la decisión>

**Fecha:** __/__/____
**Agente/Autor:** Claude / OpenCode / humano
**Tarea o épica relacionada:** TXX / EPIC-XX

### Contexto
¿Qué situación concreta obligó a esta decisión? ¿Qué tarea o especificación la dejaba abierta?

### Decisión
¿Qué se decidió, en una frase clara?

### Alternativas consideradas
- Alternativa A — por qué no se eligió
- Alternativa B — por qué no se eligió

### Justificación
¿Por qué esta opción y no otra? ¿Qué principio o convención ya existente (si alguno) la respalda?

### Impacto
¿Qué módulo(s), paquete(s) o archivo(s) toca? ¿Es reversible sin costo, o crea una dependencia a futuro?

### Documentos afectados
¿Algún archivo de `docs/architecture/` o `docs/execution/` necesita una nota o actualización menor como consecuencia (nunca los documentos estratégicos)? Si es así, cuál y qué cambio.

### Estado
Propuesta / Aceptada / Superada por DEC-YYY

### Revisión futura
¿Hay una condición o fase futura en la que esta decisión debería reconsiderarse? Si no aplica, indicarlo explícitamente ("sin revisión prevista") en vez de dejarlo en blanco.
```

## Reglas de uso

- Las decisiones se numeran de forma secuencial y nunca se renumeran, incluso si una queda superada — se marca "Superada por DEC-YYY", no se elimina (mismo principio append-only que el resto del proyecto).
- Ninguna decisión se registra retroactivamente para justificar un código ya escrito sin pasar por este proceso — se registra en el momento en que se toma, como parte de la sesión de implementación que la originó (`IMPLEMENTATION_SESSION_TEMPLATE.md`).
- Este archivo es la plantilla. Las instancias reales se acumulan en un archivo separado (por ejemplo `docs/development/decisions/DEC-LOG.md` o un archivo por decisión, según lo que el equipo prefiera cuando exista la primera decisión real que registrar) — esta plantilla no se llena directamente para no perder su valor como formato reutilizable.

## Referencias cruzadas
- `docs/development/ENGINEERING_PLAYBOOK.md` (regla 5)
- `docs/development/IMPLEMENTATION_SESSION_TEMPLATE.md`
- `docs/architecture/10-versionado/versionado-contratos.md` (si la decisión afecta a un contrato de módulo)
