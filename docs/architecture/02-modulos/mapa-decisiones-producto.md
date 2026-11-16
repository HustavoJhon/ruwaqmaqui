# Mapa: decisiones de producto (2026-11) → bounded contexts

Cómo se reparten las decisiones oficiales de producto ([`docs/product/`](../../product/vision.md)) entre los módulos **ya existentes**. Conclusión: **no hace falta ningún módulo nuevo, ningún microservicio ni ningún paquete nuevo.** El único cambio de fase es adelantar `organizations` (ya previsto) de la Fase 2 a la Fase 1 estratégica.

Estado de las propuestas: ver ADR-0002, ADR-0003 y ADR-0004 en [`../decisions/`](../decisions/README.md).

## Por módulo

| Módulo                                      | Fase estratégica | Responsabilidad existente               | Qué añaden las decisiones de 2026-11                                                                                                                  | ADR              |
| ------------------------------------------- | ---------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `identity`                                  | 1                | Cuenta, sesión, verificación de email   | Preferencia de idioma de la cuenta (no deducida del país)                                                                                             | 0004             |
| `artisan-identity`                          | 1                | Perfil público del artesano             | Idioma original de la biografía. Mostrar pertenencias (leídas de `organizations` por evento, no por consulta)                                         | 0002, 0004       |
| `organizations` _(adelantado de la Fase 2)_ | 1                | Colectivos sin arbitrar su gobernanza   | `Organization`, `Membership`, perfil colectivo, perfiles de miembros gestionados y reclamables                                                        | 0002             |
| `craft-taxonomy`                            | 1                | Oficios, técnicas, materiales, regiones | Vocabulario de materiales para las opciones de variante. Etiquetas de términos localizables                                                           | 0003, 0004       |
| `provenance-trust`                          | 1                | Verificación Niveles 0–3                | Verificación de asociaciones **[Pendiente Q-013]**                                                                                                    | 0002             |
| `permissions-audit`                         | 1                | RBAC/ABAC, auditoría append-only        | Rol de representante con alcance de organización                                                                                                      | 0002             |
| `content-authoring`                         | 2                | Historia, Proceso, versionado           | Autoría por organización (ya está en el contrato). Idioma original                                                                                    | 0002, 0004       |
| `catalog`                                   | 2 → 3            | Tienda, Producto, Colección, stock      | Modo de disponibilidad, variantes, opciones, stock por variante, plazo, capacidad, atribución de autoría, precio en moneda base                       | 0002, 0003, 0004 |
| `moderation`                                | 2                | Moderación de contenido                 | Personalización libre del comprador como contenido moderable **[Pendiente Q-040]**                                                                    | 0003             |
| `commerce`                                  | 4 → 5            | Carrito, Pedido, pago, envío            | Snapshot ampliado, estado `EnProducción`, cupo de capacidad, moneda y país del pedido, zonas de envío, adaptadores de pago y logística, liquidaciones | 0003, 0004       |
| `reputation-reviews`                        | 4                | Reseñas evidenciales                    | Reseña de calidad frente a reseña de plazo. Visibilidad en el perfil del autor                                                                        | 0003             |
| `notifications`                             | 4                | Notificaciones transaccionales          | Avisos de retraso de producción y avance de `EnProducción`. Plantillas por idioma                                                                     | 0003, 0004       |
| `trust-safety`                              | 4                | Disputas, fraude                        | Disputas por incumplimiento de plazo o de personalización                                                                                             | 0003             |
| `administration`                            | 4                | Panel operativo                         | Cola de verificación de asociaciones                                                                                                                  | 0002             |
| `localization-seo`                          | 5                | Relaciones de traducción, SEO           | Sin cambio de responsabilidad. Sus restricciones de datos aplican desde la Fase 1                                                                     | 0004             |
| `analytics-insights`                        | 6                | Consumidor puro de eventos              | EPIC-32                                                                                                                                               | 0005             |

| Paquete         | Qué añaden las decisiones de 2026-11                                        |
| --------------- | --------------------------------------------------------------------------- |
| `packages/core` | `Money` (unidades menores + ISO 4217, ya previsto), `CountryCode`, `Locale` |
| `packages/i18n` | Mensajes de interfaz es/en                                                  |

## Dependencias nuevas propuestas

Hay que añadirlas a [`../03-dependencias/dependencias-permitidas.md`](../03-dependencias/dependencias-permitidas.md) **antes** de implementar (Engineering Playbook, regla 6). No se han añadido en esta sesión porque son propuestas.

| Desde           | Hacia              | Tipo                                                                                                 | ADR  |
| --------------- | ------------------ | ---------------------------------------------------------------------------------------------------- | ---- |
| `organizations` | `artisan-identity` | Consulta síncrona de solo lectura (el perfil existe)                                                 | 0002 |
| `catalog`       | `organizations`    | Consulta síncrona de solo lectura (la organización dueña está activa y el actor es su representante) | 0002 |

## Inconsistencia previa: contratos frente a tabla de dependencias

`dependencias-permitidas.md` es **default-deny**: cualquier dependencia que no figure está prohibida. Sin embargo, los contratos de `04-contratos/` declaran estas dependencias síncronas que **no figuran** en su tabla de excepciones (`identity` y `permissions-audit` quedan cubiertas por la regla "Cualquier módulo"):

| Desde               | Hacia                                            | Declarada en                        |
| ------------------- | ------------------------------------------------ | ----------------------------------- |
| `artisan-identity`  | `craft-taxonomy`                                 | `04-contratos/artisan-identity.md`  |
| `catalog`           | `artisan-identity`                               | `04-contratos/catalog.md`           |
| `content-authoring` | `artisan-identity`                               | `04-contratos/content-authoring.md` |
| `provenance-trust`  | `artisan-identity`                               | `04-contratos/provenance-trust.md`  |
| `moderation`        | `content-authoring`                              | `04-contratos/moderation.md`        |
| `trust-safety`      | `commerce`                                       | `04-contratos/trust-safety.md`      |
| `administration`    | `provenance-trust`, `trust-safety`, `moderation` | `04-contratos/administration.md`    |

**Recomendación:** antes de implementar EPIC-03 (la primera que usa una de estas aristas), el responsable de arquitectura debe confirmar cada arista y añadirla a la tabla, o corregir el contrato. Esta sesión no lo resuelve porque decidir qué fuente es la correcta no es una tarea de documentación.
