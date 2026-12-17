# docs/implementation/ — Biblioteca práctica

No es documentación conceptual. Es la carpeta que un desarrollador (o un agente) abre mientras escribe código, no antes. Todo aquí es guía, plantilla o runbook — accionable de inmediato, sin necesidad de releer la serie estratégica, `docs/execution/`, `docs/architecture/` ni `docs/development/` para cada tarea (aunque todo lo de aquí deriva estrictamente de esos tres últimos).

## Cómo se usa

| Si vas a... | Consulta |
|---|---|
| Crear un módulo nuevo desde cero | `MODULE_CREATION_GUIDE.md` |
| Escribir un Command o una Query | `COMMAND_QUERY_GUIDE.md` |
| Publicar o consumir un evento de dominio | `EVENT_GUIDE.md` |
| Escribir pruebas para lo que acabas de construir | `TESTING_GUIDE.md` |
| Levantar el proyecto, operar la base de datos, desplegar, o resolver un problema conocido | `RUNBOOKS/` |
| Copiar un esqueleto de código como punto de partida | `TEMPLATES/` |
| Ver un módulo real completo, de punta a punta, siguiendo todas las reglas | `EXAMPLES/craft-taxonomy-example/` |

## Origen de cada regla aplicada aquí

Nada en esta carpeta inventa una convención nueva. Todo deriva de:
- `docs/architecture/` — contratos, dependencias permitidas, convenciones de nombres, estrategia de testing y migraciones
- `docs/execution/` — Definition of Done, checklists de calidad
- `docs/development/` — flujo de trabajo, checklist de revisión

Si algo aquí pareciera contradecir esas tres fuentes, esas tres fuentes tienen razón — esta carpeta se corrige, no al revés.

## Índice completo

```
docs/implementation/
├── MODULE_CREATION_GUIDE.md
├── COMMAND_QUERY_GUIDE.md
├── EVENT_GUIDE.md
├── TESTING_GUIDE.md
├── RUNBOOKS/
│   ├── bootstrap-project.md
│   ├── local-development.md
│   ├── configuration.md
│   ├── database.md
│   ├── authentication.md
│   ├── migrations.md
│   ├── docker.md
│   ├── deploy-staging.md
│   ├── rollback.md
│   └── troubleshooting.md
├── TEMPLATES/
│   ├── module-template.md
│   ├── command-template.md
│   ├── query-template.md
│   ├── event-template.md
│   ├── dto-template.md
│   ├── repository-template.md
│   ├── service-template.md
│   └── test-template.md
└── EXAMPLES/
    └── craft-taxonomy-example/   → módulo real completo, las 4 capas + tests
```
