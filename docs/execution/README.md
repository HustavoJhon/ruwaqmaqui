# RuwaqMaqui — Plan Maestro de Implementación

> **Nota 2026-11-15 ([ADR-0001](../architecture/decisions/ADR-0001-docs-raiz-canonica.md)).** Los cinco documentos estratégicos citados abajo **no están en el repositorio**: sus citas (`ARQ`, `DOM`, `BIZ`, `GOV`, `BP`) no se pueden verificar desde aquí (Q-001). Las decisiones oficiales de producto de 2026-11 están en [`docs/product/`](../product/vision.md) y prevalecen sobre cualquier afirmación atribuida a esos documentos que las contradiga (ADR-0002 a ADR-0005). Índice general: [`docs/README.md`](../README.md).

Esta carpeta traduce la documentación estratégica (congelada en v1.0) en trabajo ejecutable. No es un documento más de visión: es backlog, historias, criterios de aceptación, dependencias y orden de construcción, listos para que un desarrollador o un agente de IA empiece a construir sin tener que releer cinco documentos de 15-20 páginas cada vez.

## Documentación estratégica de referencia (v1.0, congelada)

| Documento | Contenido | Código de referencia |
|---|---|---|
| Arquitectura Técnica | Stack, capas, monorepo, base de datos, seguridad, CI/CD | `ARQ` |
| Domain & Product Bible | Visión de producto, dominios, lenguaje ubicuo, event storming, invariantes | `DOM` |
| Business Domain Bible | Reglas de negocio, ownership, ciclo de vida, modelo de ingresos | `BIZ` |
| Governance, Trust & Operations Bible | Gobernanza, Trust & Safety, verificación, disputas, auditoría | `GOV` |
| Master Product Blueprint | Visión de producto/UX, IA, MVP 1.0, dependencias, roadmap unificado | `BP` |

Estos cinco documentos son la única fuente de verdad estratégica. Esta carpeta no los reemplaza ni los reinterpreta — los traduce a unidades de trabajo. Si algo aquí contradice uno de esos documentos, el documento estratégico gana y este plan se corrige, no al revés.

## Cómo está organizada esta carpeta

```
docs/execution/
├── README.md                      → este archivo
├── 00-metodologia.md              → cómo leer todo lo demás: jerarquía, MoSCoW, complejidad, DoD
├── 01-product-backlog.md          → backlog maestro: todas las épicas, todas las fases
├── 02-epicas/                     → una épica por archivo, con sus features e historias completas
├── 03-dependencias/               → mapa de dependencias a nivel de historia
├── 04-orden-implementacion/       → secuencia exacta de construcción
├── 05-riesgos/                    → riesgos técnicos y funcionales del desarrollo
├── 06-calidad/                    → Definition of Done y checklists reutilizables
└── 07-trazabilidad/               → matriz que conecta cada historia con los 5 documentos estratégicos
```

## Alcance de este plan

Este plan detalla **a nivel de historia de usuario únicamente la Fase 0 (Fundación) y la Fase 1 (MVP comercial y narrativo)** del roadmap unificado (`BP §07`). Las Fases 2 a 6 están en el backlog maestro solo a nivel de épica, sin descomponer todavía.

Esto es una decisión deliberada de planificación por olas (*rolling wave planning*), no un vacío de trabajo: descomponer en historias capacidades que dependen de gates de fase que todavía no se han alcanzado (`BP §07`, `BP §08`) sería trabajo especulativo que casi con certeza se reescribiría. Cada fase se descompone en detalle cuando la fase anterior cierra su gate — ver `00-metodologia.md`.

## Cómo empezar

1. Lee `00-metodologia.md` — 5 minutos, evita malinterpretar el resto.
2. Abre `01-product-backlog.md` para ver el panorama completo.
3. Ve a `04-orden-implementacion/secuencia-implementacion.md` — dice literalmente por dónde empezar hoy.
4. Cada historia que vayas a construir tiene su propio archivo de épica en `02-epicas/`, con criterios de aceptación y checklists.
5. Antes de dar por cerrada una historia, corre el checklist técnico y el checklist QA de `06-calidad/`.
