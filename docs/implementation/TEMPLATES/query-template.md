# Template · Query

Ver `COMMAND_QUERY_GUIDE.md` para las reglas completas.

```ts
// application/queries/<get|list|check><Sustantivo>.ts
import type { <Entidad>RepositoryPort } from "../ports";

type Deps = {
  repository: <Entidad>RepositoryPort;
};

// Solo lectura — nunca muta, nunca publica eventos
export function make<Get|List|Check><Sustantivo>(deps: Deps) {
  return async function <get|list|check><Sustantivo>(
    params: /* parámetros mínimos necesarios */
  ): Promise<<Sustantivo>View | null> {
    return deps.repository.find(params);
  };
}
```

## Ejemplo de View de salida

```ts
// nunca se retorna la entidad de dominio cruda
export type <Sustantivo>View = {
  id: string;
  // solo los campos que el consumidor de esta Query realmente necesita
};
```

## Checklist al copiar esta plantilla
- [ ] Prefijo `get`/`list`/`check`, camelCase, inglés.
- [ ] No muta estado bajo ninguna circunstancia — si necesitas mutar, es un Command, no esta plantilla.
- [ ] Retorna una `View`, nunca la entidad de dominio directamente.
- [ ] Autorización verificada si el dato es sensible (no todas las Queries son públicas por defecto).
