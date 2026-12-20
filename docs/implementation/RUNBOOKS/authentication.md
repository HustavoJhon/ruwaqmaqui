# Runbook · Autenticación (Better Auth sobre PostgreSQL)

## Estado actual (T14b, 2026-12-13)

- `packages/auth/src/auth.ts`: `betterAuth` con `drizzleAdapter(db, { provider: "pg" })` sobre las cuatro tablas de `packages/db/schema/identity.ts` (`users`, `sessions`, `accounts` y `verifications`). Solo `emailAndPassword`: sin plugins, sin correo y sin verificación de email.
- `apps/api/src/main.ts` monta el handler en `GET` y `POST /api/auth/*`.
- **Variables** (validadas por el esquema de `packages/config` desde T17; `secret` y `baseURL` se pasan explícitos a `betterAuth()`; ver `RUNBOOKS/configuration.md` y `.env.example`):

| Variable             | Uso                                                                                                         | Si falta                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`       | PostgreSQL del runtime                                                                                      | `apps/api` no arranca: `EnvError` que nombra la variable                                                           |
| `BETTER_AUTH_SECRET` | Firma de las cookies de sesión. Debe ser el mismo entre reinicios, o las sesiones existentes dejan de valer | `apps/api` no arranca. También con < 32 caracteres o con el secreto por defecto de Better Auth                     |
| `BETTER_AUTH_URL`    | URL pública del servidor. Define el origen de confianza (CSRF) y si las cookies llevan `Secure`             | `apps/api` no arranca. También si no es `http(s)://` o lleva credenciales. Resuelve el aviso `Base URL is not set` |

- **Cookies** (por defecto, HTTP local): `better-auth.session_token` firmada, `HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`. No lleva `Secure` porque la URL es `http://`; con una `BETTER_AUTH_URL` `https://` sí lo llevaría. El cierre de sesión la expira (`Max-Age=0`) y borra la fila de `sessions`.
- **CSRF:** un `POST` con cookie de sesión y sin cabecera `Origin` recibe 403 `MISSING_OR_NULL_ORIGIN`. Con un `Origin` que no es de confianza, 403. Desde 2026-12-20 lo corta antes el CORS de `apps/api` con `{"error":"origin_not_allowed"}`; antes lo hacía Better Auth con `INVALID_ORIGIN`. La web debe llamar desde el mismo origen (la API sirve la web en producción, o el proxy de Vite en desarrollo); no se toca CORS.

## Flujo en la web (2026-12-17, [sesión 038](../../development/sessions/2026-12-17-session-038.md))

| Ruta        | Qué hace                                                                                                                                                                                                                            |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/register` | Nombre, email y contraseña (8–128). Valida en el navegador y llama a `POST /api/auth/sign-up/email`. Con éxito, entra con la sesión y va a `/account`. Si el email ya existe, muestra un mensaje genérico que no confirma la cuenta |
| `/login`    | Llama a `POST /api/auth/sign-in/email`. `?redirect=` solo acepta rutas internas de la web (no `//…`, `https://…` ni `/api/…`); por defecto va a `/account`                                                                          |
| `/account`  | Comprueba la sesión con `GET /api/auth/get-session` en cada visita; sin sesión, redirige a `/login?redirect=/account`. Muestra nombre, email y si está verificado                                                                   |
| Navegación  | Con sesión: «Account» y «Sign out» (`POST /api/auth/sign-out`); sin ella: «Login» y «Register»                                                                                                                                      |

- El cliente (`apps/web/src/lib/auth.ts`) llama siempre al mismo origen y nunca lee ni guarda el token: la cookie es `HttpOnly` y la gestiona el navegador. Los errores de Better Auth se traducen a códigos propios y la UI no muestra sus mensajes.
- **Desarrollo con Vite:** el navegador envía `Origin: http://localhost:5173`, distinto de `BETTER_AUTH_URL`, y Better Auth respondía 403 `INVALID_ORIGIN`. El proxy de `/api` (`apps/web/dev/api-proxy.ts`) apunta a `BETTER_AUTH_URL` y reescribe el `Origin`, pero **solo** si es el del propio servidor de Vite (puerto 5173, `strictPort`). Un `Origin` de otro sitio llega intacto y sigue siendo rechazado.
- **Pendiente:** la API sigue respondiendo 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` a un registro duplicado. La web no lo revela, pero la API sí. Ocultarlo del todo requiere la verificación de email (US-02.1.2), que necesita un servicio de correo.

## Probar el flujo en local

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"       # local y desechable
docker compose -f compose.dev.yml up -d --wait
export DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@127.0.0.1:55432/ruwaqmaqui_dev"
bun run db:migrate
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)" BETTER_AUTH_URL="http://127.0.0.1:3000"
bun run dev:server
```

```bash
B=http://127.0.0.1:3000; H=(-H "content-type: application/json" -H "origin: $B")
curl -s "${H[@]}" -c jar -X POST $B/api/auth/sign-up/email -d '{"email":"demo@example.invalid","password":"una-clave-larga","name":"Demo"}'
curl -s "${H[@]}" -c jar -X POST $B/api/auth/sign-in/email -d '{"email":"demo@example.invalid","password":"una-clave-larga"}'
curl -s -b jar $B/api/auth/get-session
curl -s "${H[@]}" -b jar -c jar -X POST $B/api/auth/sign-out -d '{}'
```

| Petición              | Respuesta                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /sign-up/email` | 200 `{ token, user }` y cookie. Con un email existente: 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`                                            |
| `POST /sign-in/email` | 200 `{ redirect, token, user }` y cookie. Con una contraseña o un email erróneos: 401 `INVALID_EMAIL_OR_PASSWORD` (mismo error en ambos casos) |
| `GET /get-session`    | 200 `{ session, user }` con la cookie; 200 `null` sin ella o con una cookie inválida o revocada                                                |
| `POST /sign-out`      | 200 `{ success: true }`, cookie expirada y fila de `sessions` borrada                                                                          |

## Pruebas automatizadas

| Suite                            | Qué cubre                                                                                                                                                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/auth.http.test.ts` | HTTP real contra `apps/api` arrancada como proceso, con PostgreSQL. Cubre: registro, login, `get-session`, logout, duplicado (422), credenciales malas (401), aislamiento entre usuarios, cookie alterada, CSRF (403), persistencia tras reiniciar la API y ausencia de secretos en los logs |
| `packages/auth/src/auth.test.ts` | Adaptador `pg` (sin HTTP)                                                                                                                                                                                                                                                                    |
| `apps/api/src/main.test.ts`      | Rutas y CORS (sin base de datos)                                                                                                                                                                                                                                                             |

```bash
TEST_DATABASE_URL="$DATABASE_URL" bun --cwd=apps/api test
```

La suite HTTP:

- arranca su propia API en un puerto libre, con un `BETTER_AUTH_SECRET` aleatorio y `DATABASE_URL = TEST_DATABASE_URL`, que debe ser local y estar migrada;
- crea usuarios `t14b-…@example.invalid` y los borra al terminar;
- se omite sin `TEST_DATABASE_URL` en local; en CI (`CI=true`) falta = fallo. `turbo run test` la transmite desde T20 (ver `RUNBOOKS/migrations.md`).

## Fuera de alcance (todavía)

- Verificación de email y envío de correo: EPIC-02 / Notifications.
- Formularios de `/login` y `/register` en `apps/web`: Task Spec de EPIC-02.

## CORS (US-02.2.1, 2026-12-20, [sesión 039](../../development/sessions/2026-12-20-session-039.md))

`apps/api/src/cors.ts`, montado en `/api/*`, sustituye al `cors()` sin opciones de antes. Ese `cors()`, con el patrón `/api/**`, no se ejecutaba, y con el patrón corregido habría respondido `Access-Control-Allow-Origin: *`.

| Petición a `/api/*`                                                     | Respuesta                                                                                                                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sin cabecera `Origin` (GET del mismo origen, curl, servidor a servidor) | Pasa sin cabeceras CORS                                                                                                                                                  |
| `Origin` de confianza (ver `RUNBOOKS/configuration.md`)                 | `Access-Control-Allow-Origin: <ese origen>` y `Access-Control-Allow-Credentials: true`. El preflight responde 204 con `GET,POST,PUT,DELETE,OPTIONS`, `Content-Type` y `max-age` 600 |
| Cualquier otro `Origin`, incluido `null`                                | 403 `{"error":"origin_not_allowed"}`, sin cabeceras CORS y sin llegar a Better Auth ni a otro handler                                                                    |

- Todas las respuestas llevan `Vary: Origin`. `/health` está fuera de `/api` y no pasa por CORS.
- Better Auth recibe la misma lista como `trustedOrigins`: una web autorizada en otro origen puede registrarse, iniciar sesión y cerrarla con cookies. Verificado en `apps/api/src/cors.http.test.ts`.

## Registro y enumeración de emails (pendiente de decisión)

La API revela si un email ya está registrado: 200 con cookie si es nuevo, 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` si existe, y con tiempos distintos (unos 80 ms frente a unos 4 ms, porque Better Auth no calcula el hash con un duplicado).

Better Auth 1.6.23 (`dist/api/routes/sign-up.mjs`) solo responde de forma genérica, con un usuario sintético, `token: null` y el hash calculado igualmente, si `autoSignIn: false` o `requireEmailVerification`.

- **`autoSignIn: false`:** el registro dejaría de abrir sesión, lo que cambia el contrato actual. Aun así, la existencia se puede deducir con el inicio de sesión posterior.
- **`requireEmailVerification`:** necesita un servicio de correo.

Detalle y opciones en la sesión 039.
