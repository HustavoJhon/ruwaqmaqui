# Documentación de Ruwaqmaqui

**Única raíz documental del proyecto** ([ADR-0001](architecture/decisions/ADR-0001-docs-raiz-canonica.md)). Si una sesión nueva, humana o de IA, necesita entender Ruwaqmaqui sin depender de conversaciones anteriores, empieza aquí.

## Qué es Ruwaqmaqui en un párrafo

Un **marketplace internacional** que conecta a artesanos peruanos y comunidades artesanas con compradores de todo el mundo. **Los artesanos son los protagonistas**: cada producto se presenta con la identidad, la historia, el patrimonio, la técnica y el proceso de quien lo hizo. Vende tanto **artesanos individuales como asociaciones**. Ofrece productos **en stock, bajo pedido y personalizables**. Es **internacional desde la base**, con español e inglés al inicio. Detalle: [`product/vision.md`](product/vision.md).

## Orden de lectura para una sesión nueva

1. [`product/vision.md`](product/vision.md): qué se construye y las decisiones oficiales.
2. [`product/roadmap.md`](product/roadmap.md): en qué orden se construye.
3. [`development/PROGRESS_TRACKER.md`](development/PROGRESS_TRACKER.md): **en qué punto está realmente**.
4. [`development/ENGINEERING_PLAYBOOK.md`](development/ENGINEERING_PLAYBOOK.md) y [`development/WORKFLOW.md`](development/WORKFLOW.md): cómo se trabaja.
5. La Task Specification asignada en [`execution/09-task-specifications/`](execution/09-task-specifications/README.md), más el contrato del módulo afectado en [`architecture/04-contratos/`](architecture/04-contratos/).

## Estructura

```
docs/
├── README.md                    → este índice
├── product/                     → QUÉ y POR QUÉ: visión, decisiones, reglas de producto
├── architecture/                → CÓMO encajan las piezas: principios, módulos, contratos, eventos
│   └── decisions/               → ADR: decisiones que cambian arquitectura, producto o roadmap
├── execution/                   → QUÉ se construye y EN QUÉ ORDEN: backlog, épicas, historias, task specs
├── development/                 → CÓMO se trabaja: playbook, workflow, tracker, sesiones, plantillas
├── implementation/              → CON QUÉ se escribe: guías, plantillas de código, ejemplos, runbooks
└── archive/                     → histórico, sin valor normativo (incluye el antiguo doc/)
```

## Dónde va cada tipo de documento

| Si vas a escribir…                                                           | Va en                                                                                                                                                 | Formato / plantilla                                                                        |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Visión, decisiones de producto, reglas de negocio                            | `product/`                                                                                                                                            | Marcas **[Confirmado] / [Recomendación] / [Pendiente Q-xxx]**                              |
| Algo que todavía no está decidido                                            | [`product/open-questions.md`](product/open-questions.md)                                                                                              | Una fila `Q-xxx`. Nunca se borra                                                           |
| Una decisión que cambia arquitectura, contrato, roadmap o modelo de producto | [`architecture/decisions/`](architecture/decisions/README.md)                                                                                         | `ADR-XXXX` (4 dígitos)                                                                     |
| Una decisión local de implementación                                         | Instancia de [`development/DECISION_LOG_TEMPLATE.md`](development/DECISION_LOG_TEMPLATE.md)                                                           | `DEC-XXX`                                                                                  |
| El contrato público de un módulo                                             | `architecture/04-contratos/`                                                                                                                          | [`_plantilla-contrato-modulo.md`](architecture/04-contratos/_plantilla-contrato-modulo.md) |
| Un evento de dominio nuevo                                                   | [`architecture/05-eventos/catalogo-eventos.md`](architecture/05-eventos/catalogo-eventos.md)                                                          | Primero en la tabla y después en el código                                                 |
| Una épica o historia                                                         | `execution/02-epicas/` + [`execution/01-product-backlog.md`](execution/01-product-backlog.md)                                                         | [`execution/00-metodologia.md`](execution/00-metodologia.md)                               |
| Una Task Specification                                                       | `execution/09-task-specifications/`                                                                                                                   | Formato de T01–T26                                                                         |
| El registro de una sesión de trabajo                                         | `development/sessions/AAAA-MM-DD-session-NNN.md`                                                                                                      | [`IMPLEMENTATION_SESSION_TEMPLATE.md`](development/IMPLEMENTATION_SESSION_TEMPLATE.md)     |
| El estado de una fase, épica o tarea                                         | **Solo** [`development/PROGRESS_TRACKER.md`](development/PROGRESS_TRACKER.md)                                                                         | Ningún otro documento lleva el estado                                                      |
| Un runbook operativo (despliegue, base de datos, rollback, incidentes)       | [`implementation/RUNBOOKS/`](implementation/README.md)                                                                                                | —                                                                                          |
| Pruebas                                                                      | [`implementation/TESTING_GUIDE.md`](implementation/TESTING_GUIDE.md) + [`architecture/08-testing/`](architecture/08-testing/estrategia-por-modulo.md) | —                                                                                          |
| Investigación de mercado (cuando exista)                                     | `research/` (se crea con el primer documento real)                                                                                                    | Indicar fuente y fecha. Nada inventado                                                     |
| Los cinco documentos estratégicos externos (si se incorporan)                | `strategy/` (propuesto, Q-001)                                                                                                                        | —                                                                                          |

## Índice por carpeta

### `product/`: visión y decisiones

| Documento                                                    | Contenido                                                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| [`vision.md`](product/vision.md)                             | Propósito, visión, decisiones oficiales, clientes, personas, superficies              |
| [`principles.md`](product/principles.md)                     | Principios P1–P13                                                                     |
| [`seller-model.md`](product/seller-model.md)                 | Artesanos individuales, asociaciones, membresía, atribución de autoría                |
| [`catalog.md`](product/catalog.md)                           | Stock frente a bajo pedido, variantes, personalización, capacidad, plazos, inventario |
| [`artisan-stories.md`](product/artisan-stories.md)           | Perfiles, historias, procesos, procedencia, verificación                              |
| [`commerce.md`](product/commerce.md)                         | Ciclo de vida del pedido y la producción, pagos, comisiones, liquidaciones            |
| [`trust.md`](product/trust.md)                               | Reseñas, disputas, moderación, protección del comprador                               |
| [`internationalization.md`](product/internationalization.md) | Idioma, país, monedas, envío internacional                                            |
| [`roadmap.md`](product/roadmap.md)                           | Fases estratégicas 0–6 → épicas, tensiones de dependencias                            |
| [`glossary.md`](product/glossary.md)                         | Lenguaje ubicuo español/inglés → módulo                                               |
| [`open-questions.md`](product/open-questions.md)             | Todo lo pendiente de decisión (Q-001…Q-094)                                           |

### `architecture/`: contrato técnico

[`README.md`](architecture/README.md) (índice) · [`00-principios.md`](architecture/00-principios.md) · [`01-repositorio/`](architecture/01-repositorio/estructura-fisica.md) · [`02-modulos/`](architecture/02-modulos/registro-modulos.md) (registro + [mapa de decisiones de producto](architecture/02-modulos/mapa-decisiones-producto.md)) · [`03-dependencias/`](architecture/03-dependencias/dependencias-permitidas.md) · `04-contratos/` · [`05-eventos/`](architecture/05-eventos/catalogo-eventos.md) · [`06-apis/`](architecture/06-apis/apis-publicas-esperadas.md) · `07-convenciones/` · `08-testing/` · `09-migraciones/` · `10-versionado/` · `11-acoplamiento/` · [`decisions/`](architecture/decisions/README.md)

### `execution/`: plan

[`README.md`](execution/README.md) · [`00-metodologia.md`](execution/00-metodologia.md) · [`01-product-backlog.md`](execution/01-product-backlog.md) · `02-epicas/` (EPIC-01…14) · [`03-dependencias/`](execution/03-dependencias/mapa-dependencias.md) · [`04-orden-implementacion/`](execution/04-orden-implementacion/secuencia-implementacion.md) · `05-riesgos/` · `06-calidad/` · [`07-trazabilidad/`](execution/07-trazabilidad/matriz-trazabilidad.md) · [`08-implementation-plans/`](execution/08-implementation-plans/EPIC-01-implementation-plan.md) · [`09-task-specifications/`](execution/09-task-specifications/README.md)

### `development/`: proceso

[`README.md`](development/README.md) · [`ENGINEERING_PLAYBOOK.md`](development/ENGINEERING_PLAYBOOK.md) · [`WORKFLOW.md`](development/WORKFLOW.md) · [`PROGRESS_TRACKER.md`](development/PROGRESS_TRACKER.md) · [`CODE_REVIEW_CHECKLIST.md`](development/CODE_REVIEW_CHECKLIST.md) · [`DECISION_LOG_TEMPLATE.md`](development/DECISION_LOG_TEMPLATE.md) · [`IMPLEMENTATION_SESSION_TEMPLATE.md`](development/IMPLEMENTATION_SESSION_TEMPLATE.md) · `sessions/`

### `implementation/`: biblioteca práctica

[`README.md`](implementation/README.md) · guías de módulo, command/query, eventos y testing · `TEMPLATES/` · `EXAMPLES/craft-taxonomy-example/` · `RUNBOOKS/` (bootstrap, desarrollo local, base de datos, migraciones, deploy a staging, rollback, troubleshooting)

## Jerarquía de autoridad

Cuando dos documentos se contradicen:

1. **Decisiones oficiales del product owner** (`product/`, marcadas como [Confirmado]) y los **ADR aceptados**.
2. **Serie estratégica externa** (`ARQ`, `DOM`, `BIZ`, `GOV`, `BP`): se cita pero **no está en el repositorio** (Q-001). Prevalece sobre lo que sigue solo cuando no contradice el punto 1.
3. `architecture/` (contratos, dependencias, convenciones).
4. `execution/` (épicas, historias, task specs).
5. `development/` e `implementation/` (proceso y guías: se corrigen para ajustarse a lo anterior, nunca al revés).

El **código** es la verdad sobre lo que está _implementado_. La documentación es la verdad sobre lo que está _decidido_. Si difieren, se registra en el tracker o en una sesión. No se corrige en silencio ninguno de los dos.

## Convenciones

- Idioma de la documentación: **español** (Q-004). Identificadores de código, módulos y commits: **inglés**.
- Commits: Conventional Commits, mensajes cortos en inglés.
- Enlaces internos relativos, validados al cerrar cada sesión de documentación.
