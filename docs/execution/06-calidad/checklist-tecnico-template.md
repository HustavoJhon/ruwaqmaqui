# Plantilla — Checklist Técnico por Feature

Cada épica en `02-epicas/` ya incluye un checklist técnico adaptado a su contenido específico. Esta plantilla es la base que siguieron y la que debe usarse al descomponer las épicas de Fase 2 en adelante.

## Diseño

- [ ] El modelo de datos refleja las entidades y relaciones del Domain & Product Bible (`DOM §04`, `DOM §11`) — sin inventar campos o relaciones no documentadas sin justificar por qué
- [ ] Las relaciones opcionales se implementan como opcionales (nullable), no como FK obligatoria "por si acaso"
- [ ] Los identificadores siguen la convención ULID/UUIDv7 acordada en `EPIC-01`

## Implementación

- [ ] La lógica de negocio vive en la capa de aplicación/dominio del módulo correspondiente, no mezclada en el router HTTP
- [ ] Ninguna regla de negocio crítica (invariante de `DOM §11`) se valida solo en el cliente
- [ ] El código sigue la organización modular por bounded context ya definida en `ARQ §04`

## Integración

- [ ] Se probó la integración con los módulos de los que depende (ver `03-dependencias/mapa-dependencias.md`), no solo en aislamiento
- [ ] Los eventos de dominio que produce o consume (`DOM §05`) están implementados según el Event Storming, no reinventados libremente

## Seguridad y permisos

- [ ] Cada endpoint nuevo verifica el rol/permiso correcto (`EPIC-06`)
- [ ] Las acciones sensibles quedan registradas en la bitácora de auditoría

## Rendimiento (cuando aplica)

- [ ] Las consultas que tocan el camino crítico (checkout, catálogo) tienen índices adecuados, no añadidos reactivamente después de un incidente
