# Module Creation Guide

Paso a paso para crear un módulo nuevo. Sigue este orden exacto — no es una lista de tareas independientes, cada paso asume que el anterior está cerrado.

## 0. Antes de empezar

Confirma que el módulo ya existe como fila en `docs/architecture/02-modulos/registro-modulos.md`. Nunca se crea un módulo que no esté ahí — si no está, el trabajo es primero de arquitectura (fuera de esta guía), no de implementación.

## Paso a paso

### 1. Confirmar o escribir el contrato antes que el código
Abre `docs/architecture/04-contratos/<módulo>.md`. Si ya existe (todos los módulos de Fase 0-1 lo tienen), es tu especificación — no la reinterpretes. Si el módulo es de Fase 2+ y solo está en `docs/architecture/04-contratos/fase2-6-stubs.md`, escribe primero su contrato completo con `docs/architecture/04-contratos/_plantilla-contrato-modulo.md` y ciérralo antes de escribir una sola línea de código.

### 2. Crear la carpeta física
Usa `TEMPLATES/module-template.md` como esqueleto. Estructura obligatoria (`docs/architecture/01-repositorio/estructura-fisica.md`):
```
modules/<nombre>/
├── domain/
├── application/
├── infrastructure/
├── presentation/
├── index.ts
└── package.json
```

### 3. Implementar `domain/` primero
Entidades, value objects e invariantes — sin importar nada de `infrastructure/` ni de `packages/db`. Si el módulo tiene invariantes ya fijados en el Domain & Product Bible (`DOM §11`), impleméntalos aquí como reglas verificables, no como comentarios.

### 4. Implementar `application/`
Casos de uso (Commands y Queries — ver `COMMAND_QUERY_GUIDE.md`). Define aquí los puertos (interfaces) que `infrastructure/` implementará — nunca al revés.

### 5. Implementar `infrastructure/`
Repositorio Drizzle (esquema en `packages/db/schema/<módulo>.ts`, ver `RUNBOOKS/database.md`) y cualquier adaptador externo (email, storage, pagos). Implementa exactamente los puertos definidos en el paso 4, ni uno más.

### 6. Implementar `presentation/`
Router Hono exponiendo los Commands/Queries de `application/` vía RPC interno (`docs/architecture/06-apis/apis-publicas-esperadas.md`). Los DTOs de entrada/salida se validan aquí con Zod (`TEMPLATES/dto-template.md`).

### 7. Exponer el contrato público en `index.ts`
Solo lo que `docs/architecture/04-contratos/<módulo>.md` declara como público. Nada de `domain/`, `application/` o `infrastructure/` se exporta directamente — es la regla de encapsulación más importante de toda la arquitectura (`docs/architecture/11-acoplamiento/reglas-anti-acoplamiento.md`, regla 2).

### 8. Registrar eventos nuevos
Si el módulo publica o consume un evento no listado todavía, añádelo primero a `docs/architecture/05-eventos/catalogo-eventos.md` — ver `EVENT_GUIDE.md`.

### 9. Escribir las pruebas
Sigue `TESTING_GUIDE.md` y el rigor exigido para ese módulo específico en `docs/architecture/08-testing/estrategia-por-modulo.md`.

### 10. Ensamblar en `apps/api`
Tu módulo expone `createXModule(deps)` (composition root sin contenedor de DI, `docs/architecture/00-principios.md`, principio 5). Se ensambla en `apps/api/src/main.ts` junto a los demás módulos ya existentes.

### 11. Verificar dependencias permitidas
Revisa que cada import hacia otro módulo o package está en `docs/architecture/03-dependencias/dependencias-permitidas.md`. Si necesitas uno nuevo, ese documento se actualiza primero — nunca se improvisa el import y se justifica después.

## Checklist final

- [ ] El contrato de `docs/architecture/04-contratos/<módulo>.md` existía (o se escribió) antes del código.
- [ ] `domain/` no importa nada de `infrastructure/` ni de `packages/db`.
- [ ] `index.ts` es el único punto de exportación pública del módulo.
- [ ] Todo evento publicado o consumido está en `docs/architecture/05-eventos/catalogo-eventos.md`.
- [ ] Cada import hacia otro módulo/package está permitido en `docs/architecture/03-dependencias/dependencias-permitidas.md`.
- [ ] Las pruebas cumplen el rigor exigido para este módulo (`docs/architecture/08-testing/estrategia-por-modulo.md`).
- [ ] `bunx turbo run lint typecheck test build --filter=<módulo>` pasa sin error.
- [ ] Pasado el `docs/development/CODE_REVIEW_CHECKLIST.md` completo antes de entregar.

## Referencia completa
Ver `EXAMPLES/craft-taxonomy-example/` para un módulo real que siguió estos 11 pasos de principio a fin.
