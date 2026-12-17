# T11 · Provisionar PostgreSQL gestionado

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D7).** **Tarea aplazada, no rechazada:** la elección de proveedor gestionado, región y cuenta queda pendiente del product owner _(resuelta el 2026-12-17: ver el bloque siguiente)_. No bloquea T12–T18, que se validan contra PostgreSQL local desechable; solo bloquea el corte a un entorno no local y la casilla correspondiente del checklist de EPIC-01. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

> **Propuesta (2026-12-14), aprobada el 2026-12-17:** evaluación de Neon, Supabase, RDS y Cloud SQL, con una recomendación y las decisiones D7.1–D7.8 en [`T11-propuesta-postgresql-gestionado.md`](../08-implementation-plans/T11-propuesta-postgresql-gestionado.md) ([sesión 032](../../development/sessions/2026-12-14-session-032.md)). _Texto del 14/12/2026, conservado:_ «No es una decisión aprobada: la tarea sigue aplazada y los AC siguen sin cumplir».

> **Decisiones D7 aprobadas (2026-12-17, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7», [sesión 034](../../development/sessions/2026-12-17-session-034.md)).** Prevalecen sobre el texto original donde lo contradigan. **T11 no está completada:** los tres AC siguen sin cumplir y T25 sigue bloqueada.

## Estado (2026-12-17)

| Aprobado (D7.1–D7.8)                                                                                                                                          | Pendiente (manual, del propietario de la cuenta)                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Proveedor:** Neon                                                                                                                                           | Crear la cuenta y el proyecto                                                  |
| **Región:** `aws-sa-east-1` (São Paulo), provisional hasta decidir el hosting de la API                                                                       | Provisionar PostgreSQL 18 en esa región                                        |
| **Plan:** Free para staging; Launch antes de guardar datos reales                                                                                             | Obtener `DATABASE_URL` fuera del repositorio                                   |
| **Titularidad:** cuenta propia del product owner u organizacional, con 2FA y un segundo administrador                                                         | Verificar TLS y la versión (AC1, AC2)                                          |
| **Coste máximo:** 25 USD/mes                                                                                                                                  | Verificar las sentencias preparadas con la conexión directa                    |
| **Backups:** la política propuesta (staging: 1 día y un snapshot antes de cada migración; producción: 7 días, snapshots programados y ensayo de restauración) | Aplicar `db:migrate`                                                           |
| **Secreto:** `DATABASE_URL` solo en variables de entorno o gestores de secretos autorizados; nunca en archivos ni en Vercel                                   | Comprobar `/health` contra la instancia                                        |
| **Alcance:** solo staging                                                                                                                                     | Confirmar que el repositorio no contiene la URL (AC3) y registrar la evidencia |

## Pasos para el propietario (vía A)

Ningún agente crea cuentas, maneja la URL ni se conecta a Neon. La URL nunca se pega en el chat, en un issue, en un archivo (tampoco en `.env`) ni en Vercel.

1. **Cuenta (D7.4).** Crear la cuenta de Neon, propia o de la organización. Activar 2FA y añadir un segundo administrador.
2. **Proyecto (D7.1–D7.3).**
   - Postgres **18**, región **AWS São Paulo (`aws-sa-east-1`)** y plan **Free**.
   - Nombre sugerido: `ruwaqmaqui-staging`.
   - En Neon la región de un proyecto no se puede cambiar después.
3. **URL (D7.7).**
   - Copiar la cadena de conexión **directa**: sin pooler, es decir, sin `-pooler` en el host.
   - Debe incluir `sslmode=require`.
   - Guardarla solo en el gestor de secretos que uses y, cuando exista, en la configuración del hosting de la API o en un secreto de GitHub del entorno `staging`.
4. **Cargar la URL en el shell sin que quede en el historial** (desde la raíz del repositorio, en tu máquina):
   ```bash
   read -rs DATABASE_URL && export DATABASE_URL   # pega la URL y pulsa Enter; no se muestra
   ```
5. **AC1 y AC2: versión y TLS.**
   ```bash
   psql "$DATABASE_URL" -tAc "select version();"                                            # PostgreSQL 18.x
   psql "$DATABASE_URL" -tAc "select ssl from pg_stat_ssl where pid = pg_backend_pid();"   # t
   ```
6. **Sentencias preparadas con postgres.js**, el driver de la API (D4). Con la conexión directa deben funcionar sin `prepare: false`:
   ```bash
   bun --cwd packages/db -e 'import postgres from "postgres"; const sql = postgres(process.env.DATABASE_URL, { connect_timeout: 3 }); const [a] = await sql`select ${1}::int as n`; const [s] = await sql`select count(*)::int as c from pg_prepared_statements`; console.log(JSON.stringify({ n: a.n, prepared: s.c })); await sql.end();'
   # {"n":1,"prepared":1} o más
   ```
7. **Backup (D7.6).** Crear un snapshot manual en la consola de Neon antes de la primera migración.
8. **Migraciones (D6).** La segunda ejecución no debe hacer nada:
   ```bash
   bun run db:migrate
   bun run db:migrate
   ```
9. **`/health`** con la API en tu máquina apuntando a la instancia. El secreto es desechable y la API se detiene al terminar:
   ```bash
   BETTER_AUTH_SECRET="$(openssl rand -hex 32)" BETTER_AUTH_URL=http://127.0.0.1:3000 bun run start
   # en otra terminal:
   curl -s -w ' %{http_code} %{time_total}s\n' http://127.0.0.1:3000/health   # 200
   ```
   - **Arranque en frío:** en Free el cómputo se detiene tras 5 min sin actividad. Repite el `curl` tras 6 min sin uso y anota el tiempo.
   - Si supera los 2 s del límite de `/health` (T23), responde 503. En ese caso, comunícalo antes de seguir: la propuesta prevé pasar a Launch y desactivar la parada automática.
10. **AC3: el repositorio no contiene la URL.** Busca hosts de Neon (dominio `neon` + `tech`). Ambos comandos deben dar 0:
    ```bash
    git grep '[.]neon[.]tech' | wc -l; git log --all -G'[.]neon[.]tech' --oneline | wc -l
    ```
11. **Cerrar la sesión del shell** (`unset DATABASE_URL`).
12. **Pasar la evidencia sin secretos para registrarla:**
    - la salida de `version()` y de `ssl`;
    - el JSON del paso 6;
    - la salida de `db:migrate` (×2);
    - el código y el tiempo de `/health`, en caliente y en frío;
    - la región y el plan;
    - el resultado del paso 10.

    Con eso se marcan los AC, en una sesión nueva, y se decide si T25 se desbloquea.

## Objetivo

Provisionar una instancia de PostgreSQL gestionado (Neon, Supabase Postgres, RDS o Cloud SQL, según `ARQ §18` ADR-002) para los entornos de desarrollo/staging del proyecto.

## Contexto

Esta es la única tarea de EPIC-01 que no es de código — es de infraestructura/cuenta. La Arquitectura Técnica ya decidió PostgreSQL gestionado sobre autoalojado en fases tempranas (`ARQ §06`, `ARQ §18`); esta tarea no vuelve a evaluar esa decisión, solo la ejecuta.

## Justificación

Es la tarea de mayor tiempo de espera de todo el Implementation Plan (procesos externos de cuenta/facturación) — por eso se dispara el primer día, en paralelo a todo lo demás, y deliberadamente **no bloquea** T12-T18 (que se validan contra Postgres local vía Docker Compose). Solo bloquea el corte final a un entorno real no local.

## Entradas

- Decisión ya tomada en `ARQ §18` (PostgreSQL gestionado, dialecto `postgres` en Drizzle).
- Presupuesto/cuenta de la organización para el proveedor elegido (fuera del alcance de este repositorio).

## Salidas esperadas

- Una instancia de PostgreSQL accesible por cadena de conexión, para al menos un entorno no local (desarrollo compartido o staging).
- Credenciales almacenadas fuera del repositorio (gestor de secretos o variable de entorno del proveedor de hosting/CI — nunca en `.env` versionado).

## Dependencias

Ninguna — puede iniciarse el primer día del plan, en paralelo a T01-T10.

## Archivos que probablemente serán creados o modificados

Ninguno dentro del repositorio. Esta tarea no toca código ni configuración versionada — su resultado es una credencial externa que T17 consumirá como variable de entorno.

## Riesgos específicos

- Que el equipo asuma que esta tarea bloquea el resto del plan y detenga el trabajo esperándola — riesgo ya identificado y mitigado explícitamente en el Implementation Plan (§2, §3, §9): comunicar con claridad que no es así.
- Elegir un proveedor sin validar su disponibilidad en la región del mercado de lanzamiento — nota relacionada (no bloqueante para EPIC-01, pero sí para EPIC-09/Commerce): la cobertura de proveedores de pago para el mercado objetivo es un riesgo de negocio ya señalado en `BIZ §doc13`; la elección del proveedor de base de datos es independiente de esa decisión y no debe mezclarse.

## Acceptance Criteria

- [ ] Given el proveedor elegido, when se provisiona la instancia, then se obtiene una cadena de conexión válida (`postgres://...`).
- [ ] Given la instancia provisionada, when se intenta conectar con un cliente Postgres estándar (`psql` o equivalente), then la conexión es exitosa.
- [ ] Given las credenciales obtenidas, when se almacenan, then quedan fuera del repositorio, en un gestor de secretos o en la configuración del proveedor de hosting/CI.

## Definition of Done

- Instancia accesible, credenciales gestionadas de forma segura, disponible para que T14 (validación) y el eventual cutover final la utilicen.

## Estrategia de pruebas

No aplica — es una tarea de infraestructura externa. Su validación es la conexión exitosa descrita en Acceptance Criteria.

## Validación manual

`psql "$DATABASE_URL" -c "SELECT 1;"` desde una máquina con acceso a la instancia provisionada.

## Rollback

Desprovisionar la instancia si el proveedor elegido resulta inadecuado — sin impacto en el código del repositorio, dado que ningún archivo versionado depende de esta tarea directamente (solo indirectamente vía T17, que usa una variable de entorno, no un valor hardcodeado).

## Artefactos esperados

Instancia de PostgreSQL gestionado activa y accesible; credenciales almacenadas fuera del repositorio.

## Referencias cruzadas

- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T11; §2, excepción explícita en el grafo de dependencias; §3, riesgo de percepción de bloqueo)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
