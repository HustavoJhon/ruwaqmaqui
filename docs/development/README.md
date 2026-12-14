# docs/development/ — El sistema operativo de desarrollo de RuwaqMaqui

Esta carpeta no define **qué** se construye (eso es la serie estratégica, congelada v1.0) ni **en qué orden** (`docs/execution/`) ni **cómo encajan los módulos** (`docs/architecture/`). Define **cómo trabaja, día a día, cualquier agente** — humano o IA — sobre todo lo anterior.

## Relación con el resto del sistema documental

```
Serie estratégica (frozen v1.0)      → por qué existe, qué significa, de quién es, quién gobierna
docs/execution/                       → qué se construye, en qué orden, con qué criterios
docs/architecture/                    → cómo encajan los módulos técnicamente
docs/development/  (esta carpeta)     → cómo se trabaja: flujo, roles, seguimiento, revisión
```

Ningún documento de esta carpeta decide alcance, arquitectura o reglas de negocio nuevas. Si algo aquí pareciera necesitar tomar una de esas decisiones, se detiene y se escala — exactamente la misma regla de "nunca decidir sobre la marcha" que ya rige el resto de la serie (`docs/architecture/11-acoplamiento/reglas-anti-acoplamiento.md`, regla 7, aplicada aquí al proceso de trabajo).

## Documentos

| Documento | Responde a |
|---|---|
| `ENGINEERING_PLAYBOOK.md` | El flujo completo: de recibir una Task Specification a marcarla como terminada — qué consultar, qué se puede tocar, qué nunca |
| `WORKFLOW.md` | La relación entre el agente que implementa (Claude) y el agente que revisa/integra (OpenCode) — quién hace qué, quién nunca hace qué |
| `PROGRESS_TRACKER.md` | El estado real de fases, épicas y tareas — vivo, se actualiza con cada sesión, pensado para años |
| `DECISION_LOG_TEMPLATE.md` | Cómo registrar una decisión técnica de implementación sin tocar los documentos constitucionales |
| `decisions/DEC-LOG.md` | Las decisiones de implementación ya registradas (instancias de la plantilla anterior) |
| `IMPLEMENTATION_SESSION_TEMPLATE.md` | Cómo documentar cada sesión de trabajo real |
| `CODE_REVIEW_CHECKLIST.md` | Qué se verifica, siempre, antes de dar una tarea por terminada |

## Regla de esta carpeta

Estos seis documentos son plantillas y procesos — no un registro histórico en sí mismos. Las instancias reales (una sesión documentada, una decisión registrada, el estado actual del tracker) se llenan con cada ciclo de trabajo, sin modificar nunca las plantillas de forma que rompan su compatibilidad con sesiones ya documentadas.
