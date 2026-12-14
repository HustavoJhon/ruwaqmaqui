# T11 · Provisionar PostgreSQL gestionado

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D7).** **Tarea aplazada, no rechazada:** la elección de proveedor gestionado, región y cuenta queda pendiente del product owner. No bloquea T12–T18, que se validan contra PostgreSQL local desechable; solo bloquea el corte a un entorno no local y la casilla correspondiente del checklist de EPIC-01. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

> **Propuesta pendiente de aprobación (2026-12-14):** evaluación de Neon, Supabase, RDS y Cloud SQL, con una recomendación y las decisiones D7.1–D7.8 en [`T11-propuesta-postgresql-gestionado.md`](../08-implementation-plans/T11-propuesta-postgresql-gestionado.md) ([sesión 032](../../development/sessions/2026-12-14-session-032.md)). **No es una decisión aprobada:** la tarea sigue aplazada y los AC siguen sin cumplir.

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
