# Principios Arquitectónicos (vinculantes)

Esto no es una nueva decisión — es la Arquitectura Técnica (`ARQ`) convertida en regla de cumplimiento obligatorio. Cualquier código que la contradiga se considera un defecto, no una variante aceptable.

## 1. Monolito modular, no microservicios por defecto

Un único desplegable de backend (`apps/api`) que ensambla módulos independientes. Un módulo se extrae a servicio propio solo con evidencia real de carga o equipo (`ARQ §10`), nunca de forma preventiva. Ver `03-dependencias/`.

## 2. Arquitectura hexagonal ligera dentro de cada módulo

Cuatro capas por módulo: **Dominio** (entidades, invariantes, eventos) → **Aplicación** (casos de uso) → **Infraestructura** (repositorio Drizzle, adaptadores externos) → **Presentación** (router). El Dominio y la Aplicación nunca importan Drizzle, Hono ni un SDK externo directamente — solo interfaces (puertos) que la Infraestructura implementa (`ARQ §03`).

## 3. Vertical slice como organización de primer nivel

El repositorio se organiza por módulo de dominio (`modules/catalog`, `modules/commerce`), no por capa técnica compartida globalmente. Un desarrollador que trabaja en un módulo toca una carpeta.

## 4. Bus de eventos en memoria como comunicación por defecto entre módulos

La comunicación entre módulos ocurre por eventos de dominio (`packages/events`) salvo en la lista explícita de excepciones síncronas documentada en `03-dependencias/dependencias-permitidas.md`. Un broker real (Redis Streams, Kafka) solo entra cuando un módulo se extrae a servicio propio (`ARQ §12`).

## 5. Composition root sin contenedor de inyección de dependencias

Cada módulo expone una función `createXModule(deps)` que recibe sus dependencias explícitas. Un único punto de arranque (`apps/api/src/main.ts`) construye las dependencias concretas y ensambla los módulos. No se introduce un framework de DI (`ARQ §03`).

## 6. Encapsulación real, no solo por convención

Un módulo expone su contrato público únicamente desde un punto de entrada (ver `01-repositorio/estructura-fisica.md`). Todo lo demás dentro del módulo es privado. Esta regla se hace cumplir con lint de fronteras en CI (`ARQ §04`, `docs/execution/EPIC-01`), no solo con disciplina humana.

## 7. TypeScript estricto y Zod como único lenguaje de esquema

Sin excepciones por módulo. Ver `07-convenciones/dto-command-query-event.md`.
