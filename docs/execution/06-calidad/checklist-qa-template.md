# Plantilla — Checklist QA por Feature

Base que ya siguieron los checklists QA específicos de cada épica en `02-epicas/`. Úsala tal cual al descomponer las épicas de Fase 2 en adelante.

## Funcional

- [ ] Cada Acceptance Criteria (Given/When/Then) de la historia se probó manual o automáticamente, uno por uno
- [ ] Se probaron los casos negativos explícitos (qué pasa cuando la acción *no* debería permitirse), no solo el camino feliz
- [ ] Los mensajes de error son específicos y explican qué hacer, coherente con el principio de escritura de errores del proyecto (nunca vagos ni genéricos)

## Reglas de negocio

- [ ] Se verificó que ningún invariante de `DOM §11` puede violarse desde la interfaz ni llamando directamente a la API
- [ ] Se verificó el comportamiento exacto ante los "errores y compensaciones" descritos en el Event Storming (`DOM §05`) si la historia los involucra

## Accesibilidad y estados

- [ ] La funcionalidad se probó con datos ausentes/vacíos (ej. un Perfil sin Historias, una Tienda sin Reseñas) sin errores de interfaz
- [ ] El estado de carga y el estado de error son visibles y comprensibles, no una pantalla en blanco

## Roles

- [ ] Se probó la funcionalidad con cada rol relevante (Visitante, Cliente, Artesano, Moderador, Trust & Safety, Administrador según aplique) para confirmar que cada uno ve y puede hacer exactamente lo que le corresponde — ni más ni menos

## Cierre

- [ ] La historia se probó de principio a fin en un entorno equivalente a producción, no solo en local
