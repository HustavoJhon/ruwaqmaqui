# Matriz de Dependencias Prohibidas

Este documento complementa `dependencias-permitidas.md`: en vez de una grilla exhaustiva N×N mayormente trivial (todo lo no listado como permitido ya es prohibido por la regla default-deny), aquí se nombran explícitamente los acoplamientos que **ya se identificaron como errores concretos** en la serie estratégica, para que ningún desarrollador los reintroduzca por desconocimiento.

| Prohibido | Por qué se prohíbe explícitamente | Origen del hallazgo |
|---|---|---|
| `catalog` escribe directamente en tablas de `commerce` (o viceversa) | Cada módulo es dueño exclusivo de su propio esquema — ver `09-migraciones/` | `ARQ §03` |
| `donations`, `learning` o `events-tourism` modelan su entidad principal como una fila de la tabla `orders` de `commerce` | Invariante explícita: Donación/Inscripción/Reserva son agregados propios, nunca variantes de Pedido | `DOM §11` (invariante 5) |
| `social-engagement` reutiliza la misma tabla para "Favorito" (apunta a Producto) y "Seguidor" (apunta a identidad) | Son conceptos con reglas y ciclos de vida distintos — tratarlos como polimorfismo genérico fue señalado como riesgo real de modelado | `BP §10` |
| `moderation` edita directamente el contenido de otro módulo (`content-authoring`, `catalog`) en vez de cambiar su visibilidad | Un Moderador actúa sobre visibilidad, nunca sobre el contenido ajeno — invariante de rol | `DOM §03` (definición de Moderador) |
| `search-discovery` es tratado como fuente de verdad de algún dato | Search es siempre una proyección de solo lectura, reconstruible; nunca el origen de un dato | `DOM §10` |
| Un módulo cualquiera importa `modules/x/domain` o `modules/x/application` de otro módulo directamente | Rompe la encapsulación — el único punto de entrada válido es `modules/x/index.ts` | `01-repositorio/estructura-fisica.md` |
| `packages/core` contiene una entidad o regla de negocio específica de un dominio (ej. una clase `Product` con lógica de inventario) | El shared kernel es solo para value objects genéricos sin significado de negocio propio | `11-acoplamiento/reglas-anti-acoplamiento.md` |
| `content-authoring` requiere que un Producto exista para poder publicar una Historia o Proceso (FK obligatoria) | La relación Content↔Catalog es explícitamente opcional en ambas direcciones | `DOM §10` |
| `permissions-audit` o `identity` importan cualquier `modules/*` de dominio | Un Open Host Service nunca depende de quienes lo consumen — rompería la dirección de dependencia de toda la arquitectura | `00-principios.md` |
| Un módulo consulta de forma síncrona a otro módulo fuera de la lista explícita de `dependencias-permitidas.md` | Cualquier acoplamiento síncrono nuevo requiere pasar primero por una actualización documentada de ese archivo, no improvisarse en el código | `03-dependencias/dependencias-permitidas.md` |

## Cómo se hace cumplir

Estas reglas no dependen solo de que un desarrollador las recuerde. Se aplican mediante una regla de lint de fronteras entre paquetes en CI (`docs/execution/EPIC-01`, `ARQ §04`) que falla el build ante una violación de import. Cualquier excepción nueva a `dependencias-permitidas.md` debe documentarse ahí **antes** de escribir el código que la usa, no después.
