# EPIC-02 · Identity & Access

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-01
**Objetivo de negocio:** ninguna otra épica puede empezar sin una cuenta y una sesión confiables. Esta épica también corrige dos hallazgos críticos de seguridad de la auditoría original: CORS abierto sin restricciones y ausencia de secreto de sesión gestionado.
**Trazabilidad:** `ARQ §02` `ARQ §09` `DOM §04(Identity)` `GOV §01`

## Features

### FEAT-02.1 · Registro y autenticación

#### US-02.1.1 · Registro de cuenta

Como visitante, quiero registrarme con email y contraseña, para crear una cuenta en la plataforma.

**Criterios de aceptación**

- Given un email no registrado, when completo el registro con contraseña válida, then se crea la cuenta y recibo un correo de verificación.
- Given un email ya registrado, when intento registrarme con él, then recibo un mensaje de error claro sin revelar si la cuenta existe por motivos de seguridad.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-01
**Trazabilidad:** `DOM §05(Fase 1)` `BIZ §doc4`

#### US-02.1.2 · Verificación de email

Como usuario registrado, quiero verificar mi email, para activar completamente mi cuenta.

**Criterios de aceptación**

- Given un correo de verificación válido y no expirado, when hago clic en el enlace, then mi cuenta queda marcada como `email_verified`.
- Given un enlace expirado, when intento usarlo, then puedo solicitar el reenvío del correo.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-02.1.1
**Trazabilidad:** `DOM §05(Fase 1)`

#### US-02.1.3 · Inicio de sesión seguro

Como usuario, quiero iniciar sesión y mantenerla activa de forma segura, para no tener que autenticarme en cada visita.

**Criterios de aceptación**

- Given credenciales válidas, when inicio sesión, then recibo una cookie de sesión `httpOnly`, `secure` y con `sameSite` configurado explícitamente.
- Given una sesión expirada, when hago una petición autenticada, then se me solicita iniciar sesión de nuevo sin exponer datos protegidos.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-02.1.1
**Trazabilidad:** `ARQ §09`

### FEAT-02.2 · Seguridad base de la API

#### US-02.2.1 · CORS restringido por entorno

Como equipo técnico, quiero CORS restringido a los orígenes conocidos de cada entorno, para eliminar el riesgo de configuración abierta detectado en la auditoría original del proyecto.

**Criterios de aceptación**

- Given una petición desde un origen no autorizado, when llega a `/api/**`, then es rechazada por la política CORS.
- Given una petición desde `apps/web` o `apps/site` en su entorno correspondiente, when llega a `/api/**`, then es aceptada.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-01
**Trazabilidad:** `ARQ §09` `ARQ §14(ítem crítico)`

#### US-02.2.2 · Secreto de sesión gestionado

Como equipo técnico, quiero que el secreto de firma de sesión se gestione vía variables de entorno seguras por entorno, para que no dependa de un valor por defecto inseguro.

**Criterios de aceptación**

- Given el servidor en cualquier entorno, when arranca sin el secreto definido, then falla explícitamente en vez de usar un valor por defecto silencioso.
- Given entornos distintos (dev/staging/producción), when se inspeccionan sus secretos, then son valores distintos y ninguno está en el repositorio.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-01
**Trazabilidad:** `ARQ §09`

## Checklist técnico (EPIC-02)

- [ ] Better Auth configurado con adaptador Drizzle sobre PostgreSQL (no SQLite)
- [ ] CORS con lista explícita de orígenes por entorno, sin comodín `*`
- [ ] Secreto de sesión leído de variable de entorno validada con esquema Zod al arranque
- [ ] Cookies de sesión con flags `httpOnly`/`secure`/`sameSite` verificadas en inspector de red

## Checklist QA (EPIC-02)

- [ ] Registro con email duplicado no revela si la cuenta existe
- [ ] Enlace de verificación expirado no permite activar la cuenta
- [ ] Petición CORS desde un origen no listado es rechazada (prueba manual con `curl -H Origin`)
- [ ] Servidor rechaza arrancar si falta el secreto de sesión (prueba negativa deliberada)

## Estado de implementación

- **2026-12-17 ([sesión 038](../../development/sessions/2026-12-17-session-038.md)):** la web ya registra, inicia y cierra sesión contra Better Auth (`/register`, `/login`, `/account` y la navegación según la sesión). Comprobado en Chromium headless: la cookie de sesión es `HttpOnly` y `SameSite=Lax`; `Secure` solo con una `BETTER_AUTH_URL` `https://`, todavía no verificada en un entorno real. Siguen pendientes:
  - el correo y la verificación de email (US-02.1.1 AC1 y US-02.1.2), que necesitan un servicio de correo;
  - CORS restringido por entorno (US-02.2.1), porque `apps/api` aún usa `cors()` abierto;
  - que la API no revele si un email existe en el registro.
- **2026-12-20 ([sesión 039](../../development/sessions/2026-12-20-session-039.md)):** CORS restringido por entorno (US-02.2.1).
  - Lista explícita de orígenes (`CORS_ALLOWED_ORIGINS`), sin comodines y solo `https://` en producción. En desarrollo se añaden los orígenes de Vite.
  - Un origen desconocido recibe 403 antes de llegar a Better Auth, cuyos `trustedOrigins` usan la misma lista.
  - Comprobado con pruebas HTTP con cabecera `Origin` contra la API real y Better Auth.
  - La privacidad del registro queda pendiente de decisión: Better Auth solo oculta los duplicados si el registro deja de abrir sesión (`autoSignIn: false`) o con verificación de email.
