# Contrato · modules/identity

**Tipo:** Bounded Context — Open Host Service
**Fase:** 0 · **Equipo propietario:** Core Platform
**Responsabilidad:** cuentas, credenciales y sesiones. Responde "quién es este usuario", nada más.

## Depende de (permitido)
- `packages/auth`, `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- Cualquier `modules/*` de dominio (rompería la dirección de dependencia — todos dependen de `identity`, `identity` no depende de nadie)

## Contrato público (`index.ts`)

**Commands**
- `registerAccount(input) → AccountId`
- `verifyEmail(token) → void`
- `signIn(credentials) → Session`
- `signOut(sessionId) → void`

**Queries**
- `getCurrentUser(sessionToken) → UserSummary | null`
- `getUserById(accountId) → UserSummary | null`

**Tipos/DTOs expuestos**
- `UserSummary` (id, email, emailVerified, createdAt) — nunca expone hash de contraseña ni datos de sesión interna

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `CuentaCreada` | Registro completado | accountId, email, createdAt |
| `EmailVerificado` | Verificación exitosa | accountId |

## Eventos que consume
Ninguno — `identity` es el módulo más upstream de todo el sistema.

## API pública esperada
- **Estilo:** RPC interno (`hono/client`) para `apps/web`; delegado a Better Auth para `/api/auth/**` (`ARQ §02`)
- **Consumidores esperados:** `apps/web`, `apps/site` (login/registro), `apps/mobile` (Fase 6)
- **Operaciones de alto nivel:** registro, verificación de email, inicio/cierre de sesión, consulta de sesión activa

## Notas de versionado
`UserSummary` es consumido por prácticamente todos los módulos vía evento o query — cualquier cambio de forma es breaking y sigue la política de `10-versionado/versionado-contratos.md`.
