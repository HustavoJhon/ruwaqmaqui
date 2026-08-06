# Dependencias Permitidas

## Regla general (default-deny)

Por defecto, **ningún módulo puede depender de otro módulo**. Todo par de módulos no listado explícitamente en este documento se considera prohibido — no hace falta enumerarlo en una matriz negativa: si no está aquí como permitido, está prohibido.

## Jerarquía de capas (siempre válida)

```
apps/*        → puede importar → modules/* y packages/*
modules/x     → puede importar → packages/*  (nunca modules/y directamente, salvo excepción listada abajo)
packages/*    → puede importar → otro packages/* (sin ciclos)
packages/*    → NUNCA importa  → modules/* ni apps/*
```

## Excepciones síncronas explícitamente permitidas (módulo → módulo)

Cada excepción existe porque el Domain & Product Bible (`DOM §10`) ya estableció esa relación como consulta síncrona de lectura, no como acoplamiento de escritura.

| Desde | Hacia | Tipo | Justificación (`DOM §10`) |
|---|---|---|---|
| Cualquier módulo | `identity` | Query síncrona de solo lectura | Open Host Service — "quién es este usuario" |
| Cualquier módulo | `permissions-audit` | Query síncrona (autorizar) + publicación de evento (auditar) | Open Host Service cross-cutting |
| `catalog` | `craft-taxonomy` | Query síncrona de solo lectura | Vocabulario compartido (Open Host Service) |
| `content-authoring` | `craft-taxonomy` | Query síncrona de solo lectura | Vocabulario compartido, relación opcional |
| `catalog` | `provenance-trust` | Query síncrona de solo lectura | Verificar Nivel 2 antes de publicar Producto |
| `commerce` | `catalog` | Query síncrona de solo lectura | Customer-Supplier — Commerce lee, nunca escribe en Catalog |
| `reputation-reviews` | `commerce` | Query síncrona de solo lectura | Conformist — verificar que el Pedido está "Entregado" |
| `donations` *(Fase 4)* | `commerce` (capacidad de pago) | Query/comando síncrono acotado | Solo la capacidad de pago compartida, nunca el resto de Commerce |
| `learning` *(Fase 4)* | `commerce` (capacidad de pago) | Query/comando síncrono acotado | Idéntico razonamiento — Inscripción es agregado propio, no un Pedido |
| `events-tourism` *(Fase 5)* | `commerce` (capacidad de pago) | Query/comando síncrono acotado | Idéntico razonamiento — Reserva es agregado propio |

Ninguna otra consulta síncrona entre módulos está permitida. Todo lo demás se comunica por eventos (`packages/events`) — ver `05-eventos/catalogo-eventos.md`.

## Por qué la capacidad de pago es una excepción acotada, no todo Commerce

`Donations`, `Learning` y `Events & Tourism` no pueden importar el módulo `commerce` completo — solo un sub-contrato explícito de "capacidad de pago" que `commerce` expone en su `index.ts` de forma separada del resto de su contrato (ver `04-contratos/commerce.md`). Esto evita el error de dominio ya señalado en el Domain Bible: una Donación, una Inscripción o una Reserva nunca se modelan como variantes de `Order`.

## `apps/*` entre sí

Ningún `app` importa código de otro `app`. Si dos apps necesitan compartir algo, ese algo se mueve a `packages/`.
