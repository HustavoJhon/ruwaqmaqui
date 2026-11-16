# ADR-0002 · Modelo de vendedor: artesanos individuales y asociaciones

**Estado:** Decisión de producto **Aceptada** · Mapeo arquitectónico **Propuesto**
**Fecha:** 2026-11-15
**Decisores:** Product owner (producto). Mapeo propuesto por Claude, pendiente de revisión
**Sustituye / precisa a:** el diferimiento de Organizations a la Fase 2 (`execution/01-product-backlog.md`, EPIC-17, "diferido de Fase 1 por decisión de producto", `BP §05`)

## Contexto

El backlog dejaba los colectivos (EPIC-17, módulo `organizations`) para la antigua Fase 2. La decisión oficial de 2026-11 establece que el modelo de vendedor es **AMBOS**: artesanos individuales **y** asociaciones o comunidades, con varios artesanos por asociación y con una identidad individual independiente del colectivo.

La arquitectura existente ya anticipaba este caso:

- El invariante `Tienda pertenece a exactamente un Artesano XOR una Organización` (`DOM §11` inv. 2) está en el contrato `catalog` (`createStore(ownerId, ownerType)`) y en EPIC-08.
- `content-authoring` ya expone `authorType: Artesano/Organización/Editor`.
- El módulo `organizations` ya figura en `02-modulos/registro-modulos.md` y en `04-contratos/fase2-6-stubs.md`, con su restricción de "no arbitrar la gobernanza interna".

## Decisión

**Producto (Aceptada):** como describe [`docs/product/seller-model.md`](../../product/seller-model.md).

**Arquitectura (Propuesta):**

1. **No se crea ningún módulo nuevo.** Las asociaciones viven en el bounded context **`organizations`, ya previsto**, que se adelanta de la Fase 2 a la Fase 1 estratégica (ADR-0005).
2. `organizations` es dueño de los agregados `Organization` y `Membership`. **No** es dueño del perfil del artesano: `artisan-identity` sigue siendo la única fuente de verdad del `ArtisanProfile` (P2, P9).
3. `Membership` referencia a `ArtisanProfileId` por identificador, sin copiar sus datos.
4. La **atribución de autoría** de un producto (qué artesanos lo hicieron) es un dato de `catalog`, que referencia `ArtisanProfileId`. No requiere ninguna dependencia síncrona nueva más allá de validar que el perfil existe.
5. Los **representantes** son un rol delegado con alcance de organización, en `permissions-audit` (ABAC: "puede actuar sobre `Organization X`"). Todas sus acciones quedan auditadas.
6. **Dependencias nuevas propuestas** (hay que añadirlas a `03-dependencias/dependencias-permitidas.md` **antes** de implementar, regla 6 del Engineering Playbook):
   - `organizations` → `artisan-identity`: consulta síncrona de solo lectura (el perfil existe).
   - `catalog` → `organizations`: consulta síncrona de solo lectura (la organización dueña existe y está activa, y quien publica es su representante).
   - `catalog` → `artisan-identity`: el contrato de `catalog` ya la declara, pero **no figura** en la tabla de excepciones de `dependencias-permitidas.md`. Es una de las ocho aristas que tienen esta misma inconsistencia previa (ver [`02-modulos/mapa-decisiones-producto.md`](../02-modulos/mapa-decisiones-producto.md#inconsistencia-previa-contratos-frente-a-tabla-de-dependencias)).
7. **Eventos nuevos propuestos** (hay que añadirlos a `05-eventos/catalogo-eventos.md` antes de implementar): `OrganizaciónCreada`, `MiembroAñadido`, `MiembroRetirado`.

## Alternativas consideradas

- **Modelar la asociación como un tipo de `ArtisanProfile`.** Se descartó porque mezcla identidad individual y colectiva, contradice P9 y rompe el invariante XOR de las tiendas.
- **Meter las asociaciones dentro de `artisan-identity`.** Se descartó porque `organizations` ya estaba previsto como bounded context propio, con reglas de gobernanza distintas.
- **Mantener EPIC-17 en una fase posterior y lanzar solo con individuos.** Contradice la decisión oficial.

## Consecuencias

- EPIC-17 hay que **descomponerla en historias** en la Fase 1 (hoy solo existe a nivel de épica).
- El contrato completo de `organizations` se escribe con `04-contratos/_plantilla-contrato-modulo.md` y se retira su fila de `fase2-6-stubs.md`.
- `modules/organizations/` **no existe** todavía en el código. Se crea con `implementation/MODULE_CREATION_GUIDE.md` cuando empiece EPIC-17, no en esta sesión.

## Documentos afectados

- `docs/product/seller-model.md` (nuevo)
- `docs/architecture/02-modulos/registro-modulos.md` (nota de fase)
- `docs/architecture/04-contratos/fase2-6-stubs.md` (nota)
- `docs/execution/01-product-backlog.md` (nota de alineación)

## Preguntas abiertas

Q-010, Q-011, Q-012, Q-013, Q-014 (`docs/product/open-questions.md`).
