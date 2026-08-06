# Template · Evento de dominio

Ver `EVENT_GUIDE.md` para las reglas completas. **Antes de usar esta plantilla**, añade el evento a `docs/architecture/05-eventos/catalogo-eventos.md`.

```ts
// domain/events.ts (del módulo productor)

// Nombre en español, participio pasado — exactamente como en el catálogo
export type <EventoEnEspañol>Event = {
  type: "<EventoEnEspañol>";
  payload: {
    // payload mínimo — solo lo que los consumidores conocidos necesitan
  };
  occurredAt: string; // ISO timestamp
};
```

## Publicación (dentro de un Command, tras persistir)

```ts
await eventBus.publish("<EventoEnEspañol>", {
  // payload
});
```

## Consumo (en el módulo consumidor, nunca en el productor)

```ts
// application/subscribers/on<EventoEnEspañol>.ts
eventBus.subscribe("<EventoEnEspañol>", async (payload) => {
  // reacción del módulo consumidor
  // un error aquí nunca afecta la transacción del módulo productor
});
```

## Versión incompatible (si hiciera falta romper el payload)

```ts
export type <EventoEnEspañol>V2Event = {
  type: "<EventoEnEspañol>.v2";
  payload: {
    // forma nueva
  };
  occurredAt: string;
};
// v1 y v2 conviven hasta que todos los consumidores migren — ver docs/architecture/10-versionado/versionado-contratos.md
```

## Checklist al copiar esta plantilla
- [ ] El evento ya está en `docs/architecture/05-eventos/catalogo-eventos.md` antes de implementarse.
- [ ] Nombre en español, participio pasado.
- [ ] Payload mínimo, no la entidad completa.
- [ ] Se publica después de persistir, nunca antes.
