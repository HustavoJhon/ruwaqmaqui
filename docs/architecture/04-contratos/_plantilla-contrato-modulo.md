# Plantilla — Contrato de Módulo

Todo módulo nuevo (Fase 2 en adelante) documenta su contrato con esta misma estructura antes de empezar a implementarse.

```markdown
# Contrato · modules/<nombre>

**Tipo:** Bounded Context / Open Host Service / Consumidor puro
**Fase:** N
**Equipo propietario:** ...
**Responsabilidad (una frase):** ...

## Depende de (permitido)
- ...

## Nunca depende de
- ...

## Contrato público (index.ts)
### Commands
- `NombreComando(input) → output`

### Queries
- `nombreQuery(input) → output`

### Tipos/DTOs expuestos
- ...

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|

## API pública esperada
- Estilo: RPC interno / REST+OpenAPI
- Consumidores esperados: ...
- Operaciones de alto nivel: ...

## Notas de versionado
- ...
```
