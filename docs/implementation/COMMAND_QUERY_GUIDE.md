# Command & Query Guide

Aplica la convención ya fijada en `docs/architecture/07-convenciones/dto-command-query-event.md` de forma operativa: dónde va cada cosa, cómo se nombra, cómo se valida, qué errores evitar.

## Commands

**Ubicación:** `modules/<módulo>/application/commands/<verbo><Sustantivo>.ts`
**Nombre:** verbo imperativo + sustantivo, camelCase, inglés (`publishProduct`, `confirmDelivery`, `openDispute`) — mapeado siempre al Command en español del Event Storming (`DOM §05`).
**Forma:**
```ts
// application/commands/publishProduct.ts
export async function publishProduct(
  input: PublishProductInput,   // validado con Zod, ver TEMPLATES/dto-template.md
  ctx: { actorId: string }
): Promise<{ productId: string }> {
  await authorize(ctx.actorId, "catalog:publish_product");   // permissions-audit — siempre primero

  const verificationLevel = await provenanceTrust.getVerificationLevel(ctx.actorId);
  if (verificationLevel < 2) {
    throw new DomainError("PRODUCTO_REQUIERE_VERIFICACION_NIVEL_2");
  }

  const product = Product.create(input);        // domain/ — invariantes aplicadas aquí
  await productRepository.save(product);         // infrastructure/ — vía puerto

  await eventBus.publish("ProductoPublicado", {   // solo tras persistir, nunca antes
    productId: product.id,
    storeId: product.storeId,
  });

  return { productId: product.id };               // nunca una View completa
}
```

**Reglas:**
- Un Command retorna un identificador o un resultado mínimo — si el llamador necesita el detalle completo, hace una Query aparte.
- La autorización (`permissions-audit`) se verifica antes de cualquier lógica de negocio, no después.
- Los eventos se publican **después** de que la persistencia se confirmó, nunca antes ni en paralelo.
- Toda regla de negocio crítica (invariante de `DOM §11`) se aplica en `domain/`, no en el Command directamente — el Command orquesta, no decide.

## Queries

**Ubicación:** `modules/<módulo>/application/queries/<get|list|check><Sustantivo>.ts`
**Nombre:** prefijo `get`/`list`/`check` + sustantivo (`getProduct`, `listOpenDisputes`, `checkAvailability`).
**Forma:**
```ts
// application/queries/getProduct.ts
export async function getProduct(productId: string): Promise<ProductView | null> {
  return productRepository.findById(productId);   // solo lectura, nunca muta, nunca publica eventos
}
```

**Reglas:**
- Nunca mutan estado — si una "consulta" necesita actualizar algo (ej. un contador de vistas), eso es un Command explícito, no un efecto secundario de una Query.
- Pueden ser más laxas en validación de entrada que un Command (menor riesgo), pero nunca laxas en autorización cuando el dato es sensible.
- Retornan `View`/DTOs de salida, nunca entidades de dominio crudas.

## Naming — tabla de referencia rápida

| Elemento | Convención | Ejemplo |
|---|---|---|
| Command | verbo + sustantivo, camelCase, inglés | `publishProduct` |
| Query | get/list/check + sustantivo, camelCase, inglés | `getProduct`, `listOpenDisputes` |
| Input DTO | sufijo `Input` | `PublishProductInput` |
| Output DTO / View | sufijo `View` | `ProductView` |
| Evento (ver `EVENT_GUIDE.md`) | participio pasado, español | `ProductoPublicado` |

## Validaciones

- Todo Input se valida con un esquema Zod definido junto al Command/Query o en `packages/validation` si se comparte con el cliente.
- La validación de servidor es obligatoria siempre, incluso si el cliente ya valida — nunca confiar solo en la validación de `apps/web`.
- Los errores de validación se distinguen de los errores de regla de negocio: un `ZodError` de entrada es distinto de un `DomainError` de invariante violado — no se mezclan en el mismo tipo de excepción.

## Errores comunes a evitar

- **Un Command que retorna una `View` completa** en vez de un identificador mínimo — rompe la separación Command/Query y acopla al llamador a una forma de dato más pesada de lo necesario.
- **Una Query que muta "de paso"** (ej. actualizar `lastViewedAt` dentro de `getProduct`) — cualquier mutación, por pequeña que sea, es un Command explícito.
- **Publicar el evento antes de confirmar la persistencia** — si la transacción falla después de publicar, el evento ya salió y los consumidores reaccionaron a algo que nunca ocurrió.
- **Saltarse `permissions-audit`** porque "total, ya se valida en el middleware de la ruta" — la autorización se verifica también a nivel de Command, no solo en `presentation/`.
- **Nombrar el Command en español o el Event en inglés** — invierte la convención fijada en `docs/architecture/07-convenciones/dto-command-query-event.md`.
- **Validar solo en el cliente** — cualquier regla de negocio validada únicamente en `apps/web` es, por definición, no validada.

## Referencias
- `docs/architecture/07-convenciones/dto-command-query-event.md`
- `TEMPLATES/command-template.md`, `TEMPLATES/query-template.md`, `TEMPLATES/dto-template.md`
