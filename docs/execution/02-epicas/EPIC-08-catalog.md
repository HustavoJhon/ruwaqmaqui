# EPIC-08 · Catalog

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-05 (Verificación Nivel 2 obligatoria para publicar Productos)
**Objetivo de negocio:** validar si existe demanda real de compra directa a artesanos verificados (`BP §05`).
**Trazabilidad:** `DOM §04(Catalog)` `DOM §11(invariantes 1 y 2)` `BIZ §doc4`

## Features

### FEAT-08.1 · Tienda

#### US-08.1.1 · Crear Tienda
Como artesano con Verificación Nivel 1, quiero crear mi Tienda, para empezar a publicar Productos.

**Criterios de aceptación**
- Given un Artesano con Nivel 1 aprobado, when crea su Tienda, then queda asociada exclusivamente a él (invariante: una Tienda pertenece a exactamente un Artesano u Organización, nunca ambos — `DOM §11`, ítem 2).
- Given un Artesano sin Nivel 1, when intenta crear una Tienda, then la acción se bloquea con explicación de qué falta.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-05
**Trazabilidad:** `BIZ §doc4("¿Quién puede crear una Tienda?")`

### FEAT-08.2 · Producto

#### US-08.2.1 · Publicar un Producto
Como artesano con Verificación Nivel 2, quiero publicar un Producto (nombre, precio, descripción, media, inventario), para ofrecerlo a la venta.

**Criterios de aceptación**
- Given un Artesano con Nivel 2 y Tienda creada, when publica un Producto, then queda visible en su Tienda con precio y stock definidos por él (nunca sugeridos por un algoritmo — `BIZ §doc2`, principio 12).
- Given un Artesano sin Nivel 2, when intenta publicar un Producto, then la acción se bloquea explícitamente (regla de negocio, no solo UX).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-08.1.1, EPIC-05
**Trazabilidad:** `DOM §05(Event Storming, Fase 2)` `BIZ §doc2(principio 12)`

#### US-08.2.2 · Ver el detalle de un Producto
Como comprador, quiero ver el detalle de un Producto con su Galería, precio y disponibilidad, para decidir si comprarlo.

**Criterios de aceptación**
- Given un Producto publicado, when un visitante lo abre, then ve precio, stock, Galería de medios y, si existe, el Proceso vinculado (`EPIC-07`).

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-08.2.1
**Trazabilidad:** `BIZ §doc3(Galería)`

### FEAT-08.3 · Colección

#### US-08.3.1 · Agrupar Productos en una Colección
Como artesano, quiero agrupar Productos en una Colección curada, para presentar una narrativa propia más allá del catálogo plano.

**Criterios de aceptación**
- Given dos o más Productos publicados, when los agrupo en una Colección con nombre y descripción, then aparece como unidad navegable en mi Tienda.

**Complejidad:** S · **Prioridad:** Should · **Dependencias:** US-08.2.1
**Trazabilidad:** `DOM §03(Colección)`

## Estado de implementación (sesión 041)

[Sesión 041](../../development/sessions/2026-12-20-session-041.md): US-08.2.1 y US-08.2.2 implementadas **sin Tienda** y con una regla provisional en lugar del Nivel 2: publicar exige el perfil del artesano publicado (que a su vez exige el email verificado). Se comprueba en el dominio y en la API, con pruebas negativas por HTTP. US-08.1.1 (Tienda) y US-08.3.1 (Colección) siguen pendientes de EPIC-05. El detalle no muestra Proceso vinculado (EPIC-07 no existe) y se muestra sin errores. Los checklists siguientes no se marcan: siguen redactados en términos de Tienda y Nivel 2.

## Checklist técnico (EPIC-08)

- [ ] Constraint a nivel de esquema que impide un Producto sin Tienda o una Tienda sin dueño único (Artesano XOR Organización)
- [ ] Validación server-side de Nivel 2 antes de aceptar la publicación de un Producto (no solo ocultar el botón en la UI)
- [ ] Precio y stock congelables como snapshot en el momento de un Pedido (preparación para `EPIC-09`)

## Checklist QA (EPIC-08)

- [ ] Un artesano sin Nivel 2 no puede publicar un Producto llamando directamente a la API (prueba negativa, no solo de UI)
- [ ] Una Tienda no puede crearse sin dueño (prueba negativa a nivel de esquema)
- [ ] El detalle de un Producto sin Proceso vinculado se muestra correctamente, sin errores por dato ausente
