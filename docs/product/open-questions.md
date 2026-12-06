# Preguntas abiertas

Registro único de todo lo que **no está decidido**. Los demás documentos las citan como **[Pendiente Q-xxx]**. Una pregunta se cierra moviendo su respuesta al documento correspondiente (y a un ADR si cambia arquitectura o roadmap) y marcándola aquí como `Resuelta → <enlace>`. Nunca se borra.

**Responsable** indica el rol que debería decidir, no una persona.

## Gobierno y documentación

| ID    | Pregunta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Bloquea                                     | Responsable   | Estado                                                                                                                                                                                                                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q-001 | ¿Se incorporan al repositorio los cinco documentos estratégicos (`ARQ`, `DOM`, `BIZ`, `GOV`, `BP`)? Hoy se citan en toda la documentación y no están disponibles. Ubicación propuesta: `docs/strategy/`                                                                                                                                                                                                                                                                                                  | La verificación de toda la trazabilidad     | Product owner | Abierta                                                                                                                                                                                                                                                                                                      |
| Q-002 | `development/WORKFLOW.md` dice que Claude **nunca** hace commit ni push (lo hace OpenCode). En la sesión del 2026-11-15 el product owner indicó a Claude hacer commit y push a `dev`. ¿Se actualiza el flujo o era una excepción puntual?                                                                                                                                                                                                                                                                | El proceso de integración                   | Product owner | Abierta                                                                                                                                                                                                                                                                                                      |
| Q-003 | Objetivos SMART y KPIs del producto (la tabla de `archive/legacy-doc/SDD/plan.md` nunca se llenó)                                                                                                                                                                                                                                                                                                                                                                                                        | La definición de los gates de fase          | Product owner | Abierta                                                                                                                                                                                                                                                                                                      |
| Q-004 | ¿Se mantiene el español como idioma de la documentación interna, o se migra al inglés?                                                                                                                                                                                                                                                                                                                                                                                                                   | Ninguno (hoy todo está en español)          | Product owner | Abierta                                                                                                                                                                                                                                                                                                      |
| Q-005 | T07 (AC2) exige completar registro y login desde `apps/web` contra `apps/api` "igual que antes de la reorganización", pero ese flujo nunca funcionó: formularios sin handler, `/api/auth/*` responde 404 y el esquema es incompatible con better-auth, todo desde el commit `3969eb5` ([sesión 006](../development/sessions/2026-12-05-session-006.md)). ¿Se acepta AC2 como equivalencia verificada con el estado previo, o se exige un flujo funcional (lo que adelanta trabajo de EPIC-02 y T12–T14)? | El cierre de T07 y, con él, T08 en adelante | Product owner | Resuelta → [ADR-0006](../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md): AC2 se separa. AC2a (transporte por el proxy contra un endpoint operativo) se queda en T07, pendiente de T07a. AC2b (autenticación funcional) pasa a T12/T14 y a EPIC-02. No se acepta la equivalencia como aprobación |
| Q-006 | lint-staged (T09) aplica Oxlint y Oxfmt solo a los archivos JS/TS en stage. Los `.md` y `.json` quedan fuera porque 121 de los 122 archivos sin formatear son de esos tipos y se reformatearían enteros al tocarlos (por ejemplo, 187 líneas en `PROGRESS_TRACKER.md`). ¿Se hace un commit único de reformateo y después se amplía lint-staged a `.md`/`.json`, o se mantiene el alcance actual?                                                                                                         | El formato automático de la documentación   | Product owner | Abierta                                                                                                                                                                                                                                                                                                      |

## Vendedores y asociaciones

| ID    | Pregunta                                                                                                            | Bloquea              | Responsable               | Estado  |
| ----- | ------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------- | ------- |
| Q-010 | ¿Puede un artesano pertenecer a más de una asociación?                                                              | El diseño de EPIC-17 | Producto                  | Abierta |
| Q-011 | En una venta de una tienda colectiva, ¿quién recibe el pago: la asociación o cada artesano?                         | EPIC-17, EPIC-09     | Producto + legal/finanzas | Abierta |
| Q-012 | ¿Qué consentimiento hace falta, y en qué forma, para publicar el perfil gestionado de un miembro sin cuenta propia? | EPIC-17              | Producto + legal          | Abierta |
| Q-013 | ¿Cómo se verifica una asociación (constitución, representantes, miembros)?                                          | EPIC-17, EPIC-05     | Trust & Safety            | Abierta |
| Q-014 | ¿Cómo se cierra la tienda de una asociación que se disuelve?                                                        | EPIC-17              | Producto                  | Abierta |

## Mercado y alcance

| ID    | Pregunta                                                                                         | Bloquea                     | Responsable                 | Estado  |
| ----- | ------------------------------------------------------------------------------------------------ | --------------------------- | --------------------------- | ------- |
| Q-020 | ¿Se admitirán en el futuro vendedores de fuera del Perú? Requiere aprobación estratégica         | Ninguno inmediato           | Product owner               | Abierta |
| Q-021 | ¿El mercado nacional peruano es un objetivo de lanzamiento?                                      | El alcance de la Fase 4     | Product owner               | Abierta |
| Q-022 | ¿Qué países de destino y qué monedas se habilitan en la primera venta real?                      | La Fase 4                   | Product owner + operaciones | Abierta |
| Q-023 | ¿La primera venta real (Fase 4) espera a EPIC-28/29 o puede empezar solo con productos en stock? | El orden de las Fases 3 y 4 | Product owner               | Abierta |

## Clientes y experiencia

| ID    | Pregunta                                                                                        | Bloquea                               | Responsable              | Estado  |
| ----- | ----------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------ | ------- |
| Q-030 | Validar los segmentos de comprador con investigación real (no existe ninguna en el repositorio) | Las prioridades de UX                 | Producto / investigación | Abierta |
| Q-031 | ¿Compras mayoristas o institucionales a asociaciones?                                           | Ninguno (fuera de alcance)            | Producto                 | Abierta |
| Q-032 | Arquitectura de información y superficies aprobadas                                             | El diseño de `apps/site` y `apps/web` | Producto / UX            | Abierta |

## Catálogo y producción

| ID    | Pregunta                                                                                                     | Bloquea | Responsable | Estado  |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------- | ----------- | ------- |
| Q-040 | ¿La personalización libre (texto, medidas, referencias del comprador) entra en EPIC-28? ¿Con qué moderación? | EPIC-28 | Producto    | Abierta |
| Q-041 | ¿La capacidad de producción de una asociación se declara por tienda, por miembro o de las dos formas?        | EPIC-29 | Producto    | Abierta |

## Historias y autenticidad

| ID    | Pregunta                                                                                                                   | Bloquea          | Responsable                  | Estado  |
| ----- | -------------------------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------- | ------- |
| Q-050 | Política de consentimiento y representación cultural en las historias sobre comunidades, símbolos y técnicas tradicionales | EPIC-07, EPIC-13 | Producto + asesoría cultural | Abierta |
| Q-051 | ¿El Nivel 3 de verificación se vinculará a alguna certificación externa real? No se asume ninguna                          | EPIC-23          | Trust & Safety               | Abierta |
| Q-052 | Criterios objetivos de la Verificación Nivel 1 y 2 (riesgo ya documentado)                                                 | EPIC-05          | Trust & Safety               | Abierta |

## Comercio, pagos y protección

| ID    | Pregunta                                                                                                       | Bloquea                        | Responsable              | Estado  |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------ | ------- |
| Q-060 | Política de cancelación y reembolso de piezas bajo pedido o personalizadas una vez iniciada la producción      | EPIC-29, EPIC-09               | Producto + legal         | Abierta |
| Q-061 | Normativa de protección al consumidor aplicable por país de destino                                            | Q-060, Q-080                   | Legal                    | Abierta |
| Q-070 | Proveedor de pago: cuál, con qué cobertura de región, split payments y monedas. **Validarlo antes de EPIC-09** | EPIC-09, EPIC-31               | Product owner + finanzas | Abierta |
| Q-071 | Modelo y porcentaje de comisión del marketplace                                                                | EPIC-09                        | Product owner            | Abierta |
| Q-072 | Calendario de liquidación a los vendedores, moneda de liquidación y costes cambiarios                          | EPIC-09                        | Finanzas                 | Abierta |
| Q-073 | Moneda base en la que el artesano fija sus precios (PEN, USD o a elección)                                     | EPIC-08, EPIC-31               | Producto                 | Abierta |
| Q-074 | Fuente de los tipos de cambio y quién asume el riesgo cambiario                                                | EPIC-31                        | Finanzas                 | Abierta |
| Q-080 | Política de protección del comprador (garantías, plazos de reclamo, daños en el envío)                         | EPIC-12, lanzamiento comercial | Producto + legal         | Abierta |

## Internacional y envío

| ID    | Pregunta                                                                                     | Bloquea                    | Responsable         | Estado  |
| ----- | -------------------------------------------------------------------------------------------- | -------------------------- | ------------------- | ------- |
| Q-090 | Operadores logísticos, tarifas y lista de países con envío confirmado                        | EPIC-30, la Fase 4 (Q-022) | Operaciones         | Abierta |
| Q-091 | Quién traduce el contenido narrativo y quién asume el coste                                  | EPIC-16                    | Producto            | Abierta |
| Q-092 | ¿Se admiten lenguas originarias (quechua, aimara…) en el contenido del artesano?             | EPIC-16                    | Producto            | Abierta |
| Q-093 | Restricciones aduaneras por país y material (fibras animales, maderas, semillas, patrimonio) | EPIC-30                    | Legal / operaciones | Abierta |
| Q-094 | Aranceles e impuestos de importación: quién los paga (DDP frente a DAP) y cómo se comunica   | EPIC-30                    | Operaciones + legal | Abierta |
