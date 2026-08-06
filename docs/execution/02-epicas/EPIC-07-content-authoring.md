# EPIC-07 · Content Authoring (Historia, Proceso)

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-03 (paralela a EPIC-08 — sin dependencia dura entre ellas, `BP §06`)
**Objetivo de negocio:** corrección más importante detectada en la revisión crítica del Blueprint (`BP §10`): la historia precede al producto. Esta épica es **co-requisito del MVP, no una fase posterior** — sin ella, el MVP lanzado contradice el principio de producto #1 desde el primer día.
**Trazabilidad:** `DOM §04(Content Authoring)` `DOM §02(principio 1 y 18)` `BP §01` `BP §10`

## Features

### FEAT-07.1 · Publicación de Historia

#### US-07.1.1 · Publicar una Historia
Como artesano verificado (Nivel 1 mínimo), quiero publicar una Historia sobre mi trayectoria, para que compradores me conozcan antes de comprar.

**Criterios de aceptación**
- Given un Perfil de Artesano con al menos Nivel 1, when publico una Historia con texto y media, then queda visible en mi Perfil y asociada a mí como Autor.
- Given una Historia publicada, when la edito, then se conserva el historial de versiones (invariante `DOM §11`, ítem 3 sobre autoría y evolución de contenido).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-03
**Trazabilidad:** `DOM §04` `DOM §11`

#### US-07.1.2 · Leer la Historia de un Artesano
Como visitante, quiero leer la Historia de un artesano desde su Perfil o desde Descubrir, para conocerlo antes de decidir algo.

**Criterios de aceptación**
- Given una Historia publicada, when un visitante sin cuenta la abre, then puede leerla completa sin necesidad de iniciar sesión.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-07.1.1
**Trazabilidad:** `BP §03(Information Architecture)`

### FEAT-07.2 · Publicación de Proceso

#### US-07.2.1 · Documentar el Proceso de un Producto
Como artesano, quiero documentar el Proceso de elaboración de un Producto (texto + media), para mostrar cómo se hace, incluso antes de tener el Producto publicado en Catalog.

**Criterios de aceptación**
- Given un Perfil verificado, when publico un Proceso, then puede existir independientemente de si ya tengo un Producto en Catalog (relación opcional, nunca obligatoria — `DOM §10`).
- Given un Proceso publicado, when lo vinculo a un Producto existente, then aparece referenciado desde la ficha del Producto.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-03
**Trazabilidad:** `DOM §10(relación opcional Content↔Catalog)`

#### US-07.2.2 · Ver el Proceso vinculado a un Producto
Como comprador, quiero ver el Proceso vinculado a un Producto antes de decidir comprarlo, para entender cómo fue elaborado.

**Criterios de aceptación**
- Given un Producto con Proceso vinculado, when visito su ficha, then veo el Proceso destacado antes de la sección de compra.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-07.2.1, EPIC-08
**Trazabilidad:** `BP §02(UX Vision)`

### FEAT-07.3 · Versionado de contenido

#### US-07.3.1 · Editar contenido conservando historial
Como artesano, quiero editar una Historia o Proceso publicado conservando su historial de versiones, para poder corregir o actualizar sin perder el rastro editorial.

**Criterios de aceptación**
- Given una Historia publicada, when la edito y guardo, then la versión anterior queda accesible en el historial, no sobrescrita silenciosamente.

**Complejidad:** M · **Prioridad:** Should · **Dependencias:** US-07.1.1
**Trazabilidad:** `DOM §02(principio 5)`

## Checklist técnico (EPIC-07)

- [ ] Modelo de datos con versionado (no `UPDATE` destructivo sobre el contenido publicado)
- [ ] Relación Content↔Catalog implementada como opcional (nullable), nunca como FK obligatoria
- [ ] Media de Historias/Procesos servida de forma optimizada (no bloquea el render del texto)

## Checklist QA (EPIC-07)

- [ ] Una Historia se puede publicar y leer sin que exista ningún Producto asociado al Artesano
- [ ] Editar una Historia no borra la versión anterior
- [ ] Un visitante sin cuenta puede leer Historias y Procesos públicos
