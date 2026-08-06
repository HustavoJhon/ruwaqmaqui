# Contrato · modules/administration

**Tipo:** Bounded Context sin dominio propio — compone lecturas de otros módulos
**Fase:** 1 · **Equipo propietario:** Confianza
**Responsabilidad:** panel operativo priorizado por severidad. No define reglas de negocio propias — solo agrega y enlaza a las acciones reales de otros módulos (`GOV §01`).

## Depende de (permitido)
- `provenance-trust` (query: solicitudes pendientes)
- `trust-safety` (query: disputas abiertas)
- `moderation` (query: reportes pendientes)
- `permissions-audit` (autorización de acceso al panel)
- `packages/core`

## Nunca depende de
- Ninguna escritura directa en otros módulos — `administration` solo lee y enlaza; toda acción real (aprobar verificación, resolver disputa, moderar contenido) se ejecuta a través del contrato del módulo dueño, nunca duplicada aquí

## Contrato público (`index.ts`)

**Queries**
- `getOperationalDashboard() → { pendingVerifications, openDisputes, pendingReports }` — agregado y priorizado por severidad, no por orden cronológico (fricción de UX identificada en `BP §04`)

## Eventos que publica
Ninguno — `administration` es una vista, no una fuente de eventos de dominio.

## Eventos que consume
Ninguno de forma directa — sus queries consultan el estado actual de otros módulos en el momento de la petición.

## API pública esperada
- **Estilo:** RPC interno, acceso restringido a roles internos (`permissions-audit`)
- **Consumidores esperados:** `apps/web` (panel interno, ruta separada de la experiencia pública — ver `BP §03`, Information Architecture)
- **Operaciones de alto nivel:** panel unificado de pendientes priorizados

## Notas de versionado
Este módulo es, por diseño, el más volátil en su forma de agregación (puede reorganizarse libremente sin romper contratos ajenos) precisamente porque no publica eventos ni es consumido por nadie más — cambiar su lógica de priorización no es un cambio breaking para el resto del sistema.
