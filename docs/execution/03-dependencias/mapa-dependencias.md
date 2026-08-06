# Mapa de Dependencias (nivel de historia)

Desglosa a nivel de historia el mapa de dependencias de épicas que ya existía en `BP §06`. Una flecha `A → B` significa "B no puede marcarse Hecha antes de que A esté Hecha" — no necesariamente que B deba *empezarse* después.

## Grafo por épica

```mermaid
graph TD
  E01[EPIC-01 Infraestructura] --> E02[EPIC-02 Identity]
  E01 --> E06[EPIC-06 Permissions and Audit]
  E02 --> E03[EPIC-03 Artisan Identity]
  E02 --> E06
  E03 --> E05[EPIC-05 Provenance and Trust]
  E05 --> E06
  E04[EPIC-04 Craft Taxonomy] -.paralela, sin dependencia dura.- E03
  E03 --> E07[EPIC-07 Content Authoring]
  E05 --> E08[EPIC-08 Catalog]
  E04 -.vocabulario.- E08
  E08 --> E09[EPIC-09 Commerce]
  E07 -.paralela a E08, sin dependencia dura.- E08
  E09 --> E10[EPIC-10 Reputation]
  E09 --> E11[EPIC-11 Notifications]
  E05 --> E11
  E09 --> E12[EPIC-12 Trust and Safety]
  E06 --> E12
  E07 --> E13[EPIC-13 Moderacion]
  E06 --> E13
  E12 --> E14[EPIC-14 Administration]
  E13 --> E14
  E05 --> E14
```

## Pares que pueden paralelizarse (dos equipos/dos desarrolladores distintos)

| Par | Por qué no tienen dependencia dura entre sí |
|---|---|
| EPIC-04 (Craft Taxonomy) ↔ EPIC-02/03 (Identity/Artisan Identity) | La taxonomía es un vocabulario independiente; solo se *usa* desde Artisan Identity, no se construye sobre ella |
| EPIC-07 (Content Authoring) ↔ EPIC-08 (Catalog) | Relación opcional por diseño de dominio (`DOM §10`) — un Producto puede existir sin Historia y viceversa |
| EPIC-13 (Moderación) ↔ EPIC-12 (Trust & Safety) | Ambas dependen de EPIC-06, pero no una de la otra — pueden construirse en paralelo por ser front-line vs. investigación especializada |

## Cadena crítica (ruta más larga, define el mínimo tiempo de Fase 0+1)

```
EPIC-01 → EPIC-02 → EPIC-03 → EPIC-05 → EPIC-08 → EPIC-09 → EPIC-12 → EPIC-14
```

Cualquier retraso en esta cadena retrasa el cierre de Fase 1 completa. EPIC-04, EPIC-06 (parcialmente) y EPIC-07 tienen holgura respecto a esta cadena y no deberían ser el cuello de botella si se planifican en paralelo.

## Dependencias externas (no de código)

| Dependencia | Épica afectada | Nota |
|---|---|---|
| Proveedor de pago con split payments validado para el mercado de lanzamiento | EPIC-09 | Riesgo ya señalado en `BIZ §doc13` — no está confirmado que Stripe Connect cubra la región. Bloqueante real de negocio, no solo técnico. |
| Proveedor de email transaccional contratado | EPIC-11 | Requiere decisión de compras, no solo de ingeniería |
| Criterios objetivos de Verificación Nivel 1/2 documentados por el equipo de Trust & Safety (personas, no solo software) | EPIC-05 | Sin esto, EPIC-05 se implementa sin criterio consistente de aprobación |
