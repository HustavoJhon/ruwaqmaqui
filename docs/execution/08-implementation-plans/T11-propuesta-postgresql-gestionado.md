# T11 · Propuesta de decisión: PostgreSQL gestionado (D7) — aprobada

**Estado:** **Aprobada el 17/12/2026** (D7.1–D7.8, vía A del §6), con las precisiones registradas en [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7» ([sesión 034](../../development/sessions/2026-12-17-session-034.md)). **T11 no está completada:** la cuenta, el proyecto y la instancia siguen sin crear (§6, vía A, pasos 1–4). T25 sigue bloqueada.

_Estado original (14/12/2026), que se conserva como historial:_ **Propuesta, pendiente de aprobación del product owner.** No registra ninguna decisión aprobada, no contrata servicios ni crea cuentas. T11 sigue aplazada (D7) y T25 sigue bloqueada hasta que se apruebe una de las dos vías del §6.
**Fecha:** 14/12/2026 · **Sesión:** [032](../../development/sessions/2026-12-14-session-032.md)
**Referencias:** [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución D7 · [T11](../09-task-specifications/T11-provisionar-postgresql.md) · [auditoría del Bloque 2](EPIC-01-bloque-2-auditoria-postgresql.md) §D7

## 1. Qué necesita Ruwaqmaqui (verificado en el repositorio)

| Requisito    | Estado en el código (`dev`, `9e863d8`)                                                                                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versión      | Local y CI usan PostgreSQL **18.7** (`postgres:18-alpine`, mismo digest en `compose.dev.yml` y `.github/workflows/ci.yml`)                                                                                                        |
| Esquema      | Una migración (`packages/db/migrations/0000_…sql`) con tipos básicos (`text`, `boolean`, `timestamptz`, `now()`), sin extensiones ni funciones exclusivas de PG 18. Portable a PG 15 o superior, pero la base de referencia es 18 |
| Conexión     | postgres.js, **un proceso de larga duración** (`Bun.serve`), `connect_timeout` 3 s (T24). Usa **sentencias preparadas** (opción por defecto). No configura TLS: hoy depende de lo que diga la URL (`sslmode`)                     |
| Migraciones  | `bun run db:migrate` (forward-only, expand/contract). Necesita conexión directa, no un pooler en modo transacción                                                                                                                 |
| Credenciales | Solo `DATABASE_URL` en el entorno (T17). Nada versionado                                                                                                                                                                          |
| Salud        | `/health` hace `select 1` con un límite de 2 s (T23/T24)                                                                                                                                                                          |
| Volumen      | Solo tablas de identidad (Better Auth). Datos de prueba: muy por debajo de 1 GB _(estimación)_                                                                                                                                    |

**Bloqueos que no dependen del proveedor de base de datos:**

- **No hay hosting decidido para `apps/api`.** No existe ninguna decisión documentada. Vercel solo despliega previews estáticas, que además fallan (`STATIC_BUILD_NO_OUT_DIR`), y la API es un servidor Bun de larga duración. La región de la base debe coincidir con la del hosting de la API, así que esta decisión condiciona la región.
- **El `Dockerfile` está desactualizado:** ejecuta `src/server/index.ts`, que ya no existe. No afecta a T11, pero sí a cualquier entorno no local; corresponde a T25. _(16/12/2026: corregido en la preparación de T25, [sesión 033](../../development/sessions/2026-12-16-session-033.md))_

## 2. Alternativas evaluadas

Las cuatro que nombra la especificación de T11. Etiquetas:

- **[V]** verificado en la página oficial del proveedor el 14/12/2026;
- **[E]** estimación propia;
- **[S]** supuesto sin verificar.

| Criterio                                | Neon                                                                                                                                                                   | Supabase                                                                                                                                                                                        | Amazon RDS                                                                                                                                                                                                                      | Google Cloud SQL                                                                                                                                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PostgreSQL 18**                       | **[V]** 18 por defecto en proyectos nuevos; última menor **18.7**, la misma que local y CI                                                                             | **[S]** La documentación solo habla de 15 y 17; no confirma 18. Verificar en el panel antes de elegirlo                                                                                         | **[V]** 18 desde el 14/11/2025; 18.7 desde el 26/11/2026; soporte estándar hasta el 28/02/2031                                                                                                                                  | **[V]** 18 por defecto, menor 18.6                                                                                                                                                                                     |
| **Región cercana a Perú**               | **[V]** `aws-sa-east-1` (São Paulo) para Postgres. La región no se puede cambiar                                                                                       | **[V]** `sa-east-1` (São Paulo). No se puede cambiar                                                                                                                                            | **[V]** `sa-east-1` (São Paulo)                                                                                                                                                                                                 | **[V]** `southamerica-west1` (Santiago) y `southamerica-east1` (São Paulo)                                                                                                                                             |
| **Latencia desde Lima**                 | **[E]** São Paulo, unos 60–90 ms; Santiago, unos 40–60 ms. Sin medir. Importa más la latencia entre la API y la base, que depende del hosting de la API (§1)           |                                                                                                                                                                                                 |                                                                                                                                                                                                                                 |                                                                                                                                                                                                                        |
| **Coste inicial**                       | **[V]** Free: 0 USD, sin tarjeta, 1 GB y 100 CU-h por proyecto al mes, 5 GB de egress. Launch: pago por uso, 0,106 USD/CU-h y 0,35 USD/GB-mes, sin mínimo              | **[V]** Free: 0 USD, 500 MB, **pausa tras 1 semana sin actividad**, 2 proyectos. Pro: desde 25 USD/mes (incluye 10 USD de cómputo Micro)                                                        | **[V]** Cuentas nuevas: hasta 200 USD de créditos en 6 meses; la cuenta gratuita se cierra al acabarlos. **[S]** db.t4g.micro unos 12 USD/mes en us-east-1 y más en São Paulo (agregadores; no confirmado en la página oficial) | **[V]** db-f1-micro 0,0105 USD/h (unos 7,7 USD/mes **[E]**) más SSD (unos 0,17 USD/GiB-mes **[E]**) al precio de región base; el precio de Santiago y de São Paulo no se pudo verificar. 300 USD de créditos de prueba |
| **Backups y recuperación**              | **[V]** Free: restauración instantánea de las últimas **6 h**, 1 snapshot manual, sin snapshots programados. Launch: historial hasta **7 días**, snapshots programados | **[V]** Free: **sin backups automáticos**. Pro: diarios durante 7 días; PITR desde 100 USD/mes                                                                                                  | **[V]** Backups automáticos (20 GB incluidos en el modelo antiguo de capa gratuita). **[S]** PITR incluido, retención configurable                                                                                              | **[V]** Backups automáticos incrementales y cifrados; retención configurable. **[S]** 7 por defecto. Los shared-core **no tienen SLA**                                                                                 |
| **TLS y credenciales**                  | **[S]** TLS obligatorio por defecto; no lo confirmé en las páginas leídas                                                                                              | **[V]** Recomiendan `sslmode=require`; los drivers usan `prefer` por defecto; hay un interruptor para rechazar conexiones sin TLS                                                               | **[S]** TLS disponible; hay que forzarlo con `rds.force_ssl` y configurar red (VPC y grupos de seguridad)                                                                                                                       | **[S]** TLS y conector o IP autorizadas; hay que configurar red                                                                                                                                                        |
| **Conexión desde la API y migraciones** | **[V]** Pooling hasta 10 000 conexiones. **[S]** El pooler usa PgBouncer en modo transacción; la API y `db:migrate` deberían usar la conexión directa                  | **[V]** La conexión directa es **solo IPv6** sin el complemento IPv4 (de pago). El pooler compartido en modo transacción **no admite sentencias preparadas**: obligaría a usar `prepare: false` | Conexión directa estándar. Sin cambios de código                                                                                                                                                                                | Conexión directa o Auth Proxy. Sin cambios de código                                                                                                                                                                   |
| **Operación**                           | Mínima: sin servidores ni red que configurar. **[V]** Sin actividad, el cómputo se detiene a los 5 min y en Free no se puede desactivar                                | Baja, pero incluye Auth, Storage y Realtime, que Ruwaqmaqui no usa (Better Auth)                                                                                                                | Alta: VPC, grupos de seguridad, parámetros, ventanas de mantenimiento, IAM                                                                                                                                                      | Media-alta: proyecto GCP, red, facturación                                                                                                                                                                             |
| **Portabilidad**                        | Alta: Postgres estándar, `pg_dump` y restauración. **[V]** Cambiar de versión mayor exige un proyecto nuevo y migrar los datos                                         | Alta para la base; media si se adoptan sus servicios añadidos                                                                                                                                   | Alta                                                                                                                                                                                                                            | Alta                                                                                                                                                                                                                   |

**Fuentes oficiales consultadas:**

- **Neon:** [regiones](https://neon.com/docs/introduction/regions), [versiones](https://neon.com/docs/postgresql/postgres-version-policy), [precios](https://neon.com/pricing), [planes](https://neon.com/docs/introduction/plans).
- **Supabase:** [precios](https://supabase.com/pricing), [regiones](https://supabase.com/docs/guides/platform/regions), [backups](https://supabase.com/docs/guides/platform/backups), [conexión](https://supabase.com/docs/guides/database/connecting-to-postgres).
- **AWS:** [calendario de RDS PostgreSQL](https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html), [precios](https://aws.amazon.com/rds/postgresql/pricing/), [capa gratuita](https://aws.amazon.com/free/).
- **Google Cloud:** [versiones de Cloud SQL](https://cloud.google.com/sql/docs/postgres/db-versions), [precios](https://cloud.google.com/sql/pricing), [backups](https://cloud.google.com/sql/docs/postgres/backup-recovery/backups).

## 3. Recomendación

**Neon, región `aws-sa-east-1` (São Paulo), PostgreSQL 18, para un único entorno de staging:**

- empezar en el plan **Free**;
- pasar a **Launch** antes de guardar datos que no se puedan perder.

**Por qué:**

1. Es el único con **la misma versión exacta (18.7)** que local y CI ya verificados **[V]**, sin cambios de código: postgres.js con conexión directa.
2. **Coste inicial 0** sin tarjeta **[V]**, y pago por uso después, sin mínimo **[V]**.
3. Es la opción con menos operación, adecuada para un único desarrollador.
4. Portabilidad alta: si el hosting de la API acaba en otro proveedor, se migra con `pg_dump`.

**Por qué no las demás:**

- **Supabase:** PG 18 sin confirmar; el plan Free se pausa y no tiene backups; la conexión directa es solo IPv6; y trae servicios que no se usan.
- **RDS y Cloud SQL:** más coste y más operación (red, IAM) para una base de identidad pequeña. Tendrían sentido si el hosting de la API acaba en AWS o GCP: en ese caso hay que reevaluar.
- **Santiago (Cloud SQL):** es la región más cercana a Perú, pero ese criterio solo pesa si la API también se aloja allí.

**Condiciones de la recomendación:**

- **Región provisional.** São Paulo se confirma o se cambia cuando se decida el hosting de la API (§1). La API y la base deben estar en la misma región; si el hosting queda en EE. UU., conviene `aws-us-east-1`.
- **Conexión directa (sin pooler)** para la API y `db:migrate`, con `sslmode=require` en la URL. Si alguna vez se usa el pooler, hay que añadir `prepare: false` y volver a validarlo.
- **Arranque en frío.** En Free el cómputo se detiene a los 5 min **[V]**. La primera conexión puede tardar unos cientos de ms **[S]**: `/health` podría dar un 503 puntual si supera los 2 s de T23/T24. Hay que medirlo al provisionar, y si ocurre, pasar a Launch y desactivar la parada automática.
- **Sin datos reales en Free:** el historial de restauración es de solo 6 h **[V]**.

## 4. Costes estimados (todos **[E]**, con precios **[V]** de Neon)

| Escenario                            | Supuesto                                                   | Coste mensual                                                 |
| ------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------- |
| Staging en Free                      | < 1 GB, < 100 CU-h, < 5 GB de egress                       | **0 USD**                                                     |
| Staging en Launch, uso intermitente  | 0,25 CU × unas 60 h activas + 1 GB                         | unos 1,6 + 0,35 ≈ **2 USD**                                   |
| Staging en Launch, siempre encendido | 0,25 CU × 730 h + 1 GB + 1 GB de historial de restauración | unos 19,3 + 0,35 + 0,20 ≈ **20 USD**                          |
| Producción futura (fuera de T11)     | 1 CU siempre encendido + 10 GB                             | unos 77 + 3,5 ≈ **81 USD** (revisar al planificar producción) |

## 5. Decisiones que requieren aprobación humana

> **Aprobadas el 17/12/2026.** El texto aprobado prevalece sobre esta tabla en dos puntos: D7.4 admite una cuenta propia del product owner u organizacional (con 2FA y un segundo administrador) y D7.5 fija un tope de 25 USD/mes. Además, D7.6 en Free solo cubre 6 h de restauración. Detalle en ADR-0006 «Resolución de D7».

| #    | Decisión             | Propuesta                                                                                                                                                                                         | Alternativa                                   |
| ---- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| D7.1 | Proveedor            | Neon                                                                                                                                                                                              | Supabase, RDS, Cloud SQL                      |
| D7.2 | Región               | `aws-sa-east-1`, **provisional** hasta decidir el hosting de la API                                                                                                                               | `aws-us-east-1` si la API se aloja en EE. UU. |
| D7.3 | Plan                 | Free para staging; Launch antes de guardar datos que importen                                                                                                                                     | Launch desde el principio                     |
| D7.4 | Cuenta y titularidad | Cuenta de la organización o del product owner, **no personal de quien desarrolla**, con 2FA y un segundo administrador                                                                            | —                                             |
| D7.5 | Coste aceptable      | Tope de **0 USD** en Free; con Launch, un límite de gasto de **25 USD/mes** para staging                                                                                                          | Otro tope                                     |
| D7.6 | Backups              | Staging: historial de restauración de 1 día y un snapshot manual antes de cada migración. Antes de producción: historial de 7 días, snapshots programados y un ensayo de restauración documentado | —                                             |
| D7.7 | Gestión del secreto  | `DATABASE_URL` solo en la configuración del hosting de la API y, si hace falta, como secreto de GitHub del entorno `staging`. Nunca en Vercel previews ni en archivos                             | —                                             |
| D7.8 | Alcance de T11       | Un entorno (staging). Producción queda fuera                                                                                                                                                      | —                                             |

## 6. Vías para cerrar T11 y habilitar T25

> **Vía elegida: A** (17/12/2026). El registro de la decisión (paso 5) está hecho: ADR-0006, la especificación de T11, la sesión 034 y el tracker. Los pasos 1–4 siguen pendientes y los hace el propietario de la cuenta. La lista operativa está en la [especificación de T11](../09-task-specifications/T11-provisionar-postgresql.md).

**Vía A: aprobar D7.1–D7.8 y ejecutar T11.** Lo hace una persona con la cuenta; ningún agente crea cuentas ni maneja credenciales.

1. El product owner crea la cuenta y el proyecto (PG 18, región aprobada) y guarda la URL **fuera del repositorio**.
2. **AC1 y AC2:** `psql "$DATABASE_URL" -c "select version();"` muestra PostgreSQL 18.x con TLS (`sslmode=require`).
3. **AC3:** la URL solo está en el gestor de secretos o en la configuración del hosting; una revisión del repositorio confirma 0 apariciones.
4. **Recomendado, no exigido por los AC:** `db:migrate` contra la instancia, medir el arranque en frío y `/health` desde la API cuando exista hosting.
5. Registrar la decisión en ADR-0006 (Resolución D7), la especificación de T11, una sesión y el tracker.

**Vía B: excepción formal (si no se quiere decidir ni contratar ahora).** El product owner aprueba que EPIC-01 se cierre sin entorno no local.

- **Requisitos que quedarían pendientes:**
  - el ítem del checklist técnico «PostgreSQL gestionado provisionado en al menos un entorno no local»;
  - los AC1–AC3 de T11;
  - la parte de la validación de extremo a extremo que dependa de una instancia remota.
    Pasarían como dependencia explícita a la primera épica que necesite un entorno no local (el despliegue de staging).
- **Riesgos:**
  - la compatibilidad con un proveedor real (TLS, poolers, arranque en frío, latencia) no se verifica hasta más tarde, y el defecto aparecería al desplegar;
  - EPIC-02 empezaría sin staging, así que toda la validación seguiría siendo local y en CI;
  - riesgo de que la excepción se vuelva permanente: requiere una fecha o un disparador de revisión.
- **Cómo registrarla:** una nueva entrada en ADR-0006 §Resolución (D7 → excepción con disparador), una nota en T11 y en el checklist del plan, y la fila de T11 del tracker.

**En ambas vías**, T25 sigue teniendo otros pendientes ajenos a T11:

- ~~el `Dockerfile` desactualizado;~~ _(corregido el 16/12/2026, sesión 033)_
- ~~`DATABASE_URL=/data/sqlite.db` en `docker-compose.yml`;~~ _(corregido el 16/12/2026, sesión 033)_
- la validación de extremo a extremo en un entorno limpio;
- la consulta a `/health` desde otra máquina.
