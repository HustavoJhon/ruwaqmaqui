# Convenciones — DTOs, Commands, Queries y Events

## El idioma del dominio es español; el código es inglés — con vínculo obligatorio

El Ubiquitous Language del negocio (`DOM §03`, `BIZ §03`) está en español porque es el lenguaje que artesanos, equipo de producto y documentación estratégica comparten. El código sigue la convención estándar de la industria TypeScript (identificadores en inglés). Ningún documento estratégico resolvió esta tensión — se resuelve aquí:

**Regla:** todo Command, Query y Event en código lleva, en su definición, un comentario o mapeo explícito a su término exacto del Ubiquitous Language en español. Nunca se traduce libremente ni se inventa un término nuevo en inglés sin ese vínculo — el nombre en inglés es una traducción literal del término ya establecido, no una reinterpretación.

Ejemplo de correspondencia obligatoria (no es código, es la tabla de mapeo que debe existir):

| Español (Ubiquitous Language / Event Storming) | Inglés (código) |
|---|---|
| Comando `PublicarProducto` | `publishProduct` |
| Evento `ProductoPublicado` | `ProductoPublicado` (los eventos de dominio conservan su nombre en español incluso en código — ver regla siguiente) |

## Eventos de dominio: nombre en español, siempre

A diferencia de Commands/Queries (verbos de acción, en inglés por convención de API), los **Events** conservan el nombre exacto en español que ya tienen en el Event Storming (`DOM §05`) y en `05-eventos/catalogo-eventos.md` — `ProductoPublicado`, `PedidoConfirmado`, nunca `ProductPublished`. Razón: el evento es el artefacto que más directamente representa al negocio y el que más se discute entre equipo técnico y no técnico — traducirlo rompe la trazabilidad con el resto de la serie estratégica.

## DTOs

- **Input DTOs**: sufijo `Input` (`PublishProductInput`). Validados con Zod en la capa de `presentation/`, nunca confiar en validación de cliente únicamente.
- **Output DTOs / Views**: sufijo `View` (`ProductView`, `OrderView`). Nunca exponen campos internos de infraestructura (IDs de fila técnica ajenos al dominio, hashes, tokens).
- Todo DTO compartido entre módulo y cliente vive en `packages/validation` o se genera desde el esquema Zod del propio módulo consumido vía `packages/api-client` — nunca se duplica manualmente en dos lugares.

## Commands

- Verbo imperativo + sustantivo, en inglés (`publishProduct`, `confirmDelivery`, `openDispute`).
- Representan intención, son inmutables una vez creados, se validan antes de entrar a `application/`.
- Un Command nunca retorna una `View` completa — retorna un identificador o un resultado mínimo; si el llamador necesita el detalle, hace una Query aparte.

## Queries

- Prefijo `get`/`list`/`check` (`getProduct`, `listOpenDisputes`, `checkAvailability`).
- Son de solo lectura, nunca mutan estado, nunca publican eventos.
- Pueden ser más laxas en validación de entrada que los Commands (son de bajo riesgo), pero nunca laxas en autorización.

## Events

- Verbo en participio pasado + sustantivo, en español (`ProductoPublicado`, `PedidoEntregado`).
- Inmutables, versionados aditivamente (`10-versionado/versionado-contratos.md`).
- Todo evento nuevo se registra primero en `05-eventos/catalogo-eventos.md` antes de implementarse.
