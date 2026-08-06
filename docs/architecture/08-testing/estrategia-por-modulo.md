# Estrategia de Testing por Módulo

Pirámide ya decidida en `ARQ §13`: Vitest (unit/integración) + Playwright (E2E acotado a flujos críticos). Este documento asigna el rigor exigido a cada módulo — no todos necesitan el mismo nivel.

| Módulo | Rigor exigido | Tipo obligatorio | Nota |
|---|---|---|---|
| `identity` | Alto | Unit (dominio) + integración (con Better Auth real) + seguridad (intentos de bypass de sesión) | Base de todo el sistema — un defecto aquí compromete todo lo demás |
| `permissions-audit` | Alto | Unit + prueba explícita de intento de bypass de rol por cada acción sensible | Ver `06-calidad/checklist-qa-template.md` del plan de ejecución, ya exige esto por historia |
| `provenance-trust` | Alto | Unit (reglas de nivel) + integración (flujo completo de solicitud→revisión→notificación) | Regla de negocio crítica: nunca permitir Nivel 2 sin Nivel 1 previo |
| `catalog` | Alto | Unit (invariantes: Tienda con dueño único, Producto requiere Nivel 2) + integración con `provenance-trust` | La integración cruzada es el punto más frágil — probarla explícitamente, no asumir que las unidades bastan |
| `commerce` | Alto | Unit (snapshot de precio, transiciones de estado del Pedido) + integración (checkout completo con proveedor de pago en modo sandbox) + prueba de condición de carrera de inventario | Es el módulo con más invariantes de negocio de todo el MVP |
| `reputation-reviews` | Medio | Unit (regla de Pedido entregado) + integración con `commerce` | Lógica simple, pero el invariante anti-fraude no es negociable en cobertura |
| `content-authoring` | Medio | Unit (versionado, relación opcional con Catalog) | Menor complejidad transaccional que Commerce |
| `craft-taxonomy` | Bajo-Medio | Unit sobre consultas, prueba de datos semilla reproducibles | Módulo mayormente de lectura |
| `artisan-identity` | Medio | Unit + integración de lectura pública sin sesión | Debe probarse explícitamente el acceso anónimo (`docs/execution/EPIC-03`) |
| `notifications` | Medio | Integración (evento → envío real en entorno de prueba) | El riesgo no es la lógica, es la pérdida silenciosa de notificaciones — probar reintentos |
| `trust-safety` | Alto | Unit + integración de plazos (`GOV §04`) | Los plazos son parte del contrato de negocio, deben probarse como regla, no solo documentarse |
| `moderation` | Medio | Unit (visibilidad vs. edición — nunca debe poder editar contenido ajeno) | Prueba negativa explícita: intentar editar contenido desde `moderation` debe ser imposible por diseño de API, no solo por convención |
| `administration` | Bajo | Integración de agregación (dashboard muestra datos correctos de los tres módulos que consulta) | No tiene dominio propio que testear en unidad |

## Regla transversal

Ningún módulo se considera con testing suficiente si sus invariantes de negocio (`DOM §11`) no tienen al menos una prueba que confirme explícitamente que **no pueden violarse** — no basta con probar el camino feliz.
