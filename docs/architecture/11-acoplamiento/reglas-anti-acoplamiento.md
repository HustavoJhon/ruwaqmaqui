# Reglas Anti-Acoplamiento

Reglas concretas y verificables, no aspiraciones. Cada una tiene un mecanismo de cumplimiento, no solo una explicación.

## 1. Lint de fronteras entre paquetes es obligatorio en CI, no opcional

Ya establecido en `docs/execution/EPIC-01`. Ningún import que viole `03-dependencias/dependencias-permitidas.md` debe poder mergearse — el pipeline lo bloquea antes que cualquier revisor humano lo note.

## 2. Ningún módulo importa las capas internas de otro

Solo `modules/x/index.ts` es público. Un import de `modules/x/domain/...` o `modules/x/application/...` desde fuera de `modules/x` es siempre un defecto, sin excepción de "es solo por esta vez".

## 3. Eventos por defecto, llamada síncrona como excepción documentada

Toda comunicación entre módulos es por evento salvo que esté explícitamente en la lista de `03-dependencias/dependencias-permitidas.md`. Añadir una excepción nueva a esa lista es una decisión arquitectónica que se documenta primero, se implementa después.

## 4. Ningún módulo consulta la base de datos de otro directamente

Un módulo nunca hace `SELECT`/`JOIN` contra las tablas de otro módulo. Si necesita ese dato, lo pide a través del contrato público del módulo dueño. Esto es más lento que un `JOIN` directo — es el costo aceptado a cambio de poder migrar o extraer un módulo sin romper a los demás (`ARQ §10`).

## 5. Los Open Host Service (`identity`, `permissions-audit`, `craft-taxonomy`) nunca dependen hacia abajo

Estos tres módulos son ampliamente consumidos por diseño, pero ninguno de ellos importa nunca un `modules/*` de dominio. Si algún día pareciera necesario, es señal de que la responsabilidad está mal ubicada — se resuelve moviendo la responsabilidad, no rompiendo la dirección de dependencia.

## 6. El shared kernel (`packages/core`) no crece con lógica de dominio

Si un tipo o función en `packages/core` empieza a necesitar conocer las reglas de un dominio específico (por ejemplo, cómo se calcula el precio final de un Producto con impuestos), esa lógica no pertenece ahí — pertenece al módulo de ese dominio. Un `packages/core` que crece rápido y de forma no genérica es una alerta a revisar en la siguiente revisión de arquitectura, no una comodidad a aprovechar.

## 7. Ninguna funcionalidad nueva introduce un acoplamiento no listado sin actualizar este directorio primero

Si al implementar una historia de `docs/execution/` un desarrollador (humano o IA) descubre que necesita un acoplamiento entre dos módulos que no está en `03-dependencias/dependencias-permitidas.md`, el primer paso es actualizar ese documento con la justificación — nunca escribir el import y seguir adelante. Esta carpeta deja de ser un contrato útil en el momento en que el código empieza a divergir de ella en silencio.
