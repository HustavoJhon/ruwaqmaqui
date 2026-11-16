# RuwaqMaqui — Contrato de Arquitectura Ejecutable

Esta carpeta es el contrato técnico vinculante para toda implementación futura. No repite la Arquitectura Técnica ni el Domain & Product Bible — los traduce a reglas concretas y verificables: qué puede importar qué, qué expone cada módulo, qué eventos existen, cómo se nombra cada cosa. Si dos desarrolladores (o dos agentes de IA) trabajan en módulos distintos siguiendo solo esta carpeta, sus módulos deben poder integrarse sin fricción.

## Relación con el resto de la documentación

| Carpeta/documento | Responde a |
|---|---|
| Serie estratégica (Arquitectura Técnica, Domain, Business, Governance, Blueprint) | Por qué existe cada cosa, qué significa, de quién es, quién gobierna |
| `docs/execution/` | Qué se construye, en qué orden, con qué criterios de aceptación (historias de Fase 0 y Fase 1) |
| `docs/architecture/` (esta carpeta) | **Cómo** se construye técnicamente para que las piezas encajen — contratos, dependencias, convenciones |

Ningún documento de esta carpeta inventa alcance nuevo. Cada módulo descrito aquí ya existe como dominio en el Domain & Product Bible (`DOM §04`) o como épica en `docs/execution/01-product-backlog.md`. Esta carpeta no amplía el backlog — lo hace construible.

## Índice

1. `00-principios.md` — reglas arquitectónicas no negociables (recapitulación vinculante, no nueva decisión)
2. `01-repositorio/estructura-fisica.md` — árbol físico completo del repositorio
3. `02-modulos/registro-modulos.md` — todos los módulos, su tipo, fase y ownership
4. `03-dependencias/` — qué puede depender de qué, y qué está explícitamente prohibido
5. `04-contratos/` — un archivo por módulo: responsabilidad, contrato público, eventos, API esperada
6. `05-eventos/catalogo-eventos.md` — catálogo consolidado de todos los eventos de dominio
7. `06-apis/apis-publicas-esperadas.md` — superficie de API esperada por módulo
8. `07-convenciones/` — DTOs, Commands, Queries, Events y nombres
9. `08-testing/estrategia-por-modulo.md` — rigor de testing exigido por tipo de módulo
10. `09-migraciones/estrategia-migraciones.md` — cómo evoluciona el esquema sin romper nada
11. `10-versionado/versionado-contratos.md` — cómo cambian los contratos sin romper consumidores
12. `11-acoplamiento/reglas-anti-acoplamiento.md` — reglas concretas para que ningún módulo se convierta en una dependencia de todos

## Una nota de higiene documental encontrada al escribir esto

El repositorio ya tiene una carpeta `doc/` (singular, minúscula) con planificación temprana (`doc/arquitecture.md`, `doc/modules.md`, `doc/pages.md`, `doc/rol.md`, `doc/SDD/`) anterior a toda esta serie, y ahora conviven con `docs/execution/` y `docs/architecture/` (plural). Es una inconsistencia real de nomenclatura, no un error de esta entrega — se deja anotada aquí para que se resuelva deliberadamente (fusionar `doc/` dentro de `docs/` o archivarla) en vez de arrastrarse en silencio.

> **Resuelto el 2026-11-15** ([ADR-0001](decisions/ADR-0001-docs-raiz-canonica.md)). `doc/` se archivó en [`docs/archive/legacy-doc/`](../archive/legacy-doc/README.md) y `docs/` es la única raíz documental. El índice central está en [`docs/README.md`](../README.md). Las decisiones de arquitectura nuevas se registran en [`decisions/`](decisions/README.md). Cómo se reparten los bounded contexts según las decisiones de producto de 2026-11: [`02-modulos/mapa-decisiones-producto.md`](02-modulos/mapa-decisiones-producto.md).
