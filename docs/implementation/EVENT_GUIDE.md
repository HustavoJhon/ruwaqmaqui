# Event Guide

Cómo publicar y consumir eventos de dominio sobre `packages/events`, siguiendo `docs/architecture/03-dependencias/` (comunicación por defecto entre módulos) y `docs/architecture/10-versionado/versionado-contratos.md`.

## Antes de escribir código

Todo evento, nuevo o modificado, se registra primero en `docs/architecture/05-eventos/catalogo-eventos.md` — productor, consumidores previstos, payload conceptual. Un evento implementado sin esa entrada previa es un defecto, no un atajo aceptable.

## Cómo publicar un evento

```ts
// dentro de un Command, después de confirmar la persistencia
await eventBus.publish("ProductoPublicado", {
  productId: product.id,
  storeId: product.storeId,
  precio: product.price,
});
```

**Reglas:**
- El nombre del evento es exactamente el que aparece en `docs/architecture/05-eventos/catalogo-eventos.md` — participio pasado, español, sin variación.
- El payload lleva **solo lo que los consumidores conocidos necesitan** — nunca la entidad completa "por si acaso". Si un consumidor nuevo necesita un campo que no está, se añade de forma aditiva (ver "Versionado" abajo), no se adivina de antemano.
- Se publica siempre después de que la transacción de persistencia se confirmó — nunca antes, nunca en paralelo a una operación que podría fallar.

## Cómo consumir un evento

```ts
// dentro del módulo consumidor — nunca en el módulo productor
eventBus.subscribe("PedidoEntregado", async (payload) => {
  await reviewEligibility.markEligible(payload.orderId);
});
```

**Reglas:**
- La suscripción vive en el módulo **consumidor**, nunca en el productor — el productor no sabe ni le importa quién escucha.
- Un consumidor nunca bloquea al productor: la publicación del evento no espera a que todos los consumidores terminen de reaccionar.
- Un error dentro de un consumidor nunca revierte ni afecta la transacción original del productor — se maneja (log, reintento, cola de errores) dentro del propio consumidor.
- Antes de suscribirse a un evento de otro módulo, confirma que esa relación productor→consumidor está en `docs/architecture/05-eventos/catalogo-eventos.md` — si no está, se añade primero.

## Versionado

Los eventos son **aditivos por defecto**:
- Se puede añadir un campo nuevo opcional sin romper a ningún consumidor existente.
- **Nunca** se elimina ni se renombra un campo que ya tiene consumidores.
- Si hace falta un cambio incompatible, se publica un evento nuevo versionado (`ProductoPublicado.v2`), y ambas versiones conviven hasta que todos los consumidores migren — momento en el que `v1` se retira explícitamente, actualizando el catálogo.

## Compatibilidad

- Un evento sin ningún consumidor conocido en el momento de implementarse es una señal de alerta — probablemente no debería existir todavía (YAGNI aplicado a eventos, no solo a features, `docs/architecture/05-eventos/catalogo-eventos.md`, regla de publicación).
- Antes de modificar el payload de un evento existente, revisa la columna "Consumidores" del catálogo — un cambio sin esa revisión previa no se considera completo, aunque compile.

## Referencias
- `docs/architecture/05-eventos/catalogo-eventos.md`
- `docs/architecture/10-versionado/versionado-contratos.md`
- `TEMPLATES/event-template.md`
