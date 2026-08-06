# Template · Command

Ver `COMMAND_QUERY_GUIDE.md` para las reglas completas. Esto es el esqueleto a copiar.

```ts
// application/commands/<verboSustantivo>.ts
import { z } from "zod";
import type { EventBus } from "@ruwaqmaqui/events";
import type { PermissionsPort } from "@ruwaqmaqui/permissions-audit";

// 1. Input DTO — validado con Zod, sufijo Input
export const <VerboSustantivo>InputSchema = z.object({
  // campos de entrada
});
export type <VerboSustantivo>Input = z.infer<typeof <VerboSustantivo>InputSchema>;

// 2. Dependencias explícitas (puertos, nunca imports directos de infraestructura)
type Deps = {
  repository: <Entidad>RepositoryPort;
  eventBus: EventBus;
  permissions: PermissionsPort;
};

// 3. El Command en sí
export function make<VerboSustantivo>(deps: Deps) {
  return async function <verboSustantivo>(
    input: <VerboSustantivo>Input,
    ctx: { actorId: string }
  ): Promise<{ id: string }> {
    // a) Validar entrada
    const parsed = <VerboSustantivo>InputSchema.parse(input);

    // b) Autorizar — siempre antes de cualquier lógica de negocio
    const allowed = await deps.permissions.can(ctx.actorId, "<módulo>:<acción>", parsed);
    if (!allowed) throw new UnauthorizedError();

    // c) Aplicar reglas de dominio (invariantes de DOM §11 si el módulo los tiene)
    const entity = <Entidad>.create(parsed);

    // d) Persistir
    await deps.repository.save(entity);

    // e) Publicar evento — solo después de persistir, nombre en español
    await deps.eventBus.publish("<EventoEnEspañol>", {
      id: entity.id,
      // payload mínimo necesario, ver docs/architecture/05-eventos/catalogo-eventos.md
    });

    // f) Retornar identificador mínimo, nunca una View completa
    return { id: entity.id };
  };
}
```

## Checklist al copiar esta plantilla
- [ ] Nombre en camelCase, inglés, verbo + sustantivo.
- [ ] Autorización antes que lógica de negocio.
- [ ] Evento publicado después de persistir, no antes.
- [ ] Retorna un identificador mínimo, no una View.
