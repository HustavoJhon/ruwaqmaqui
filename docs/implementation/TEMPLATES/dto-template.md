# Template · DTOs (Input / View)

Ver `docs/architecture/07-convenciones/dto-command-query-event.md` para las reglas completas.

## Input DTO

```ts
import { z } from "zod";

export const <Accion>InputSchema = z.object({
  nombre: z.string().min(1).max(200),
  precio: z.number().positive(),
  // nunca incluir campos que el actor no debería poder establecer directamente
  // (ej. "id", "createdAt", "verificado" — esos los asigna el sistema, no el input)
});

export type <Accion>Input = z.infer<typeof <Accion>InputSchema>;
```

## View DTO (salida)

```ts
export type <Entidad>View = {
  id: string;
  nombre: string;
  precio: number;
  createdAt: string;
  // nunca expone campos internos de infraestructura:
  // sin hashes, sin tokens, sin IDs de fila técnica ajenos al dominio
};
```

## Reglas
- Todo Input se valida con Zod en `presentation/`, nunca solo en el cliente.
- Un DTO compartido entre módulo y `apps/web` vive en `packages/validation` o se infiere vía `packages/api-client` — nunca se duplica manualmente en dos lugares.
- Un Input nunca incluye campos que el sistema debe asignar (`id`, timestamps, estados derivados) — esos se generan en `application/` o `domain/`, no llegan desde el cliente.

## Checklist al copiar esta plantilla
- [ ] Sufijo `Input` u `View` según corresponda.
- [ ] Ningún campo interno de infraestructura expuesto en un `View`.
- [ ] El esquema Zod vive junto al Command/Query que lo usa, o en `packages/validation` si se comparte.
