# T24 · Gate — verificar degradación controlada de `/health`

## Objetivo
Confirmar, apagando deliberadamente la conexión a la base de datos en un entorno de prueba, que `/health` (T23) refleja correctamente el fallo — no que simplemente responde `200` porque el proceso del servidor sigue vivo.

## Contexto
Quinto y último gate de bloque del Implementation Plan antes del cierre general (T25). Mismo patrón que T07/T10/T21: ninguna verificación de "funciona en el caso feliz" se da por suficiente sin su contraparte de fallo deliberado.

## Justificación
Riesgo señalado explícitamente en el Implementation Plan (§3, mismo texto que en T23): un health check que no distingue entre "el proceso está vivo" y "el servicio es realmente operable" es peor que no tener health check, porque genera confianza falsa en un orquestador o en el propio equipo durante un incidente real.

## Entradas
- Endpoint `/health` de T23.
- Un entorno de prueba donde se pueda interrumpir la conexión a PostgreSQL de forma segura (sin afectar T11 ni ningún entorno real).

## Salidas esperadas
- Confirmación positiva de que `/health` responde con un código de error explícito cuando la base de datos no está disponible.
- Confirmación positiva de que, al restaurar la conexión, `/health` vuelve a responder `200` sin necesidad de reiniciar el proceso del servidor (recuperación, no solo detección).

## Dependencias
- T23 completada.

## Archivos que probablemente serán creados o modificados
Ninguno — tarea de verificación pura.

## Riesgos específicos
- Ejecutar esta prueba contra un entorno compartido o contra la instancia gestionada de T11 en vez de un entorno de prueba aislado — la interrupción de conexión debe practicarse siempre sobre PostgreSQL local (el mismo usado desde T14), nunca contra una instancia que otras personas puedan estar usando.

## Acceptance Criteria
- [ ] Given `apps/api` corriendo con PostgreSQL local disponible, when se detiene el contenedor de PostgreSQL, then una solicitud subsecuente a `/health` responde con un código de error explícito (no `200`, no un timeout sin respuesta).
- [ ] Given la base de datos caída, when se registra el evento, then el logger estructurado de T22 captura el fallo con contexto suficiente.
- [ ] Given la base de datos restaurada, when se vuelve a solicitar `/health`, then responde `200` de nuevo sin necesidad de reiniciar `apps/api`.

## Definition of Done
- Los tres criterios de aceptación verificados en una sesión real, con evidencia (captura de las respuestas HTTP en ambos estados).

## Estrategia de pruebas
Prueba manual dirigida, complementaria a cualquier prueba automatizada ya cubierta en T23. Si el tiempo lo permite, se recomienda automatizar este caso como prueba de integración reutilizable para EPIC-02 en adelante, aunque no es obligatorio para cerrar este gate.

## Validación manual
1. Levantar `apps/api` con PostgreSQL local disponible; confirmar `/health` en `200`.
2. Detener el contenedor de PostgreSQL.
3. Solicitar `/health` de nuevo; confirmar código de error explícito.
4. Reiniciar el contenedor de PostgreSQL.
5. Solicitar `/health` una vez más; confirmar retorno a `200` sin reiniciar `apps/api`.

## Rollback
No aplica — si el gate falla, se vuelve a T23 para corregir la lógica de verificación del health check.

## Artefactos esperados
Ninguno nuevo — confirmación verificada de degradación y recuperación controladas.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T24; §3, riesgo de falso positivo de salud)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.4.1)
- Arquitectura: `docs/architecture/06-apis/apis-publicas-esperadas.md`
