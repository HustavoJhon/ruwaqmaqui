# Template · Service / Adapter (infraestructura externa)

Para integraciones con servicios externos (email, storage, pagos) — implementan un puerto definido en `application/`, igual que un repositorio, pero sin persistencia propia del dominio.

## Puerto (en `application/ports.ts`)

```ts
export interface EmailSenderPort {
  send(to: string, template: string, data: Record<string, unknown>): Promise<void>;
}
```

## Adaptador (en `infrastructure/adapters/<Proveedor>EmailAdapter.ts`)

```ts
export class ResendEmailAdapter implements EmailSenderPort {
  constructor(private readonly apiKey: string) {}

  async send(to: string, template: string, data: Record<string, unknown>): Promise<void> {
    // llamada al SDK/API del proveedor externo
    // cualquier error de red o del proveedor se traduce a un error de dominio conocido,
    // nunca se deja escapar el error crudo del SDK hacia application/
  }
}
```

## Reglas
- El nombre del adaptador incluye el proveedor concreto (`ResendEmailAdapter`), mientras que el puerto es agnóstico del proveedor (`EmailSenderPort`) — cambiar de proveedor implica escribir un adaptador nuevo, no tocar `application/`.
- Ningún módulo de `application/` o `domain/` importa el SDK del proveedor directamente — solo el adaptador lo hace.
- Los errores del proveedor externo se traducen a errores de dominio conocidos antes de propagarse hacia arriba.

## Checklist al copiar esta plantilla
- [ ] Implementa exactamente un puerto ya definido en `application/`.
- [ ] El nombre del proveedor está en la clase del adaptador, no en el puerto.
- [ ] Los errores del SDK externo se traducen, no se propagan crudos.
