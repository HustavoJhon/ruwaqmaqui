# Metodología

## Jerarquía de trabajo

```
Épica (EPIC-XX)
  └─ Feature (FEAT-XX.Y)
       └─ User Story (US-XX.Y.Z)
            └─ Acceptance Criteria (Given/When/Then)
```

- **Épica**: una capacidad completa del Master Product Blueprint (`BP §05`, `BP §06`) o del Domain & Product Bible (`DOM §04`). Agrupa valor de negocio, no una capa técnica.
- **Feature**: una porción entregable e independientemente demostrable de una épica.
- **User Story**: la unidad de trabajo real. Formato `Como <rol>, quiero <acción>, para <beneficio>`. El rol usa siempre el vocabulario del Ubiquitous Language (`DOM §03`, `BIZ §03`) — nunca "usuario" genérico.
- **Acceptance Criteria**: formato Given/When/Then. Una historia sin AC verificable no está lista para desarrollarse (ver Definition of Ready implícita en `06-calidad/definition-of-done.md`).

## IDs

`EPIC-01`, `FEAT-01.1`, `US-01.1.1`. El primer número identifica la épica en todo el plan; se conserva estable aunque la épica se reordene en el backlog.

## Priorización (MoSCoW)

| Nivel | Significado en este proyecto |
|---|---|
| **Must** | Bloqueante para el gate de su fase (`BP §08`). Sin esto, la fase no se considera cerrada. |
| **Should** | Valioso, pero la fase puede cerrar sin él bajo restricción de tiempo — se arrastra a la fase siguiente sin renegociar prioridad. |
| **Could** | Deseable. Es lo primero que se recorta si hay presión de calendario. |
| **Won't** | Explícitamente fuera de esta fase — referencia directa a `BP §05` ("Queda fuera") o a una capacidad de fase posterior en `BP §07`. |

## Complejidad (S / M / L / XL)

Estimación relativa, no en horas exactas — para priorizar y detectar historias mal cortadas.

| Talla | Orden de magnitud | Regla |
|---|---|---|
| **S** | 1–2 días, un desarrollador | Cambio acotado a un módulo, sin nuevas decisiones de modelado |
| **M** | 3–5 días | Toca un flujo completo (ej. un caso de uso de principio a fin) |
| **L** | 1–2 semanas | Involucra varios módulos o una decisión de modelado nueva |
| **XL** | Más de 2 semanas | **Señal de alerta**: la historia está mal cortada y debe partirse antes de entrar en desarrollo, no desarrollarse como XL |

Ninguna historia de Fase 0/1 en este plan debería quedar en XL — si durante el desarrollo una historia se revela como XL, se divide y se documenta la división en el propio archivo de la épica.

## Planificación por olas (*rolling wave*)

Fase 0 y Fase 1 están descompuestas a nivel de historia porque son las que se construyen ahora. Fases 2–6 aparecen en `01-product-backlog.md` solo a nivel de épica, con prioridad y complejidad estimadas de forma agregada. Cuando el gate de una fase se cumple (`BP §08`), esa fase siguiente se descompone en historias siguiendo exactamente este mismo formato — no antes. Esto es consistente con YAGNI, ya establecido como principio del proyecto en el Domain Bible (`DOM §02`).

## Dependencias

Cada historia declara sus dependencias por ID. Una dependencia significa "no puede pasar a Hecho antes de que la dependencia esté Hecha" — no necesariamente que deba empezarse después (dos historias pueden desarrollarse en paralelo si su dependencia real es solo de integración final, no de diseño). El detalle vive en `03-dependencias/mapa-dependencias.md`.

## Checklists

Cada épica en `02-epicas/` cierra con dos checklists reutilizables como plantilla base (`06-calidad/checklist-tecnico-template.md` y `checklist-qa-template.md`), adaptados a lo específico de esa épica. Ninguna historia se marca "Hecha" sin pasar ambos.

## Trazabilidad

Cada historia lleva anotados los códigos de los documentos estratégicos que la originan o restringen (`ARQ`, `DOM`, `BIZ`, `GOV`, `BP`, con su número de sección). El detalle consolidado vive en `07-trazabilidad/matriz-trazabilidad.md`.
