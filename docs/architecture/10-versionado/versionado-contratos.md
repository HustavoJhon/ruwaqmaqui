# Versionado de Contratos

Tres tipos de contrato, tres estrategias distintas — no existe una única "política de versionado" válida para los tres.

## 1. Contratos RPC internos (`hono/client`)

Ventaja ya señalada en `ARQ §07`: el tipado es de extremo a extremo dentro del monorepo. Un cambio incompatible en un Command o Query **falla en tiempo de compilación** para todo consumidor dentro del monorepo — no hace falta un número de versión explícito porque TypeScript ya impone la disciplina.

**Regla:** si el compilador no rompe, el cambio no es breaking. Si el compilador rompe en un módulo consumidor, ese cambio no se mergea sin actualizar también a los consumidores afectados en el mismo cambio (o coordinarlo explícitamente si son de otro equipo propietario).

## 2. Eventos de dominio (`packages/events`)

Los eventos no tienen la misma red de seguridad del compilador — un consumidor puede quedarse "atrasado" escuchando una forma vieja del evento sin que nada falle en build. Por eso:

- **Los eventos son aditivos por defecto**: se pueden agregar campos nuevos opcionales sin romper a nadie.
- **Nunca se elimina ni se renombra un campo existente** de un evento que ya tiene consumidores — si hace falta un cambio incompatible, se publica un evento nuevo versionado (`ProductoPublicado.v2`) y ambas versiones conviven hasta que todos los consumidores migren, momento en el cual `v1` se retira explícitamente (registrado en `05-eventos/catalogo-eventos.md`).
- Todo evento nuevo o modificado se registra primero en `05-eventos/catalogo-eventos.md` — ese archivo es la fuente de verdad de qué versión de cada evento está vigente.

## 3. API pública externa (Fase 6, REST+OpenAPI)

Cuando `Public API/Integrations` exista, sigue la política de transparencia ya establecida en el Governance Bible (`GOV §06`): **60 días de aviso mínimo** antes de cualquier cambio incompatible, versionado explícito en la URL o cabecera (`/api/v1/...`), y period de convivencia de versiones — el mismo principio de "nunca romper sin avisar" que ya rige los cambios de comisión (`BIZ §doc2`, principio 16), aplicado ahora a contratos técnicos.

## Regla general de impacto

Antes de cambiar cualquier contrato documentado en `04-contratos/`, preguntar: ¿quién más lo consume? La respuesta está en la columna "Depende de (permitido)" de cada módulo consumidor y en `05-eventos/catalogo-eventos.md`. Un cambio sin esa revisión previa no se considera completo, aunque compile.
