# Arquitectura Física del Repositorio

```
ruwaqmaqui/
├── apps/
│   ├── site/                   → Astro. Superficie pública SEO (Fase 2-3)
│   ├── web/                    → React + TanStack Router/Query. App autenticada
│   ├── api/                    → Hono. Ensambla todos los módulos, expone /api/**
│   └── mobile/                 → React Native/Expo (Fase 6)
│
├── modules/                    → un paquete de workspace por bounded context
│   ├── identity/
│   ├── artisan-identity/
│   ├── craft-taxonomy/
│   ├── provenance-trust/
│   ├── permissions-audit/
│   ├── content-authoring/
│   ├── catalog/
│   ├── commerce/
│   ├── reputation-reviews/
│   ├── notifications/
│   ├── trust-safety/
│   ├── moderation/
│   ├── administration/
│   ├── search-discovery/       → Fase 2
│   ├── localization-seo/       → Fase 2
│   ├── organizations/          → Fase 2
│   ├── social-engagement/      → Fase 3
│   ├── messaging/               → Fase 3
│   ├── learning/                 → Fase 4
│   ├── donations/                 → Fase 4
│   ├── events-tourism/             → Fase 5
│   └── analytics-insights/          → transversal, Fase 2+
│
├── packages/                   → shared kernel, sin lógica de negocio de dominio
│   ├── core/                   → Money, Slug, MediaRef, Result/Either, DateRange
│   ├── db/                     → cliente Drizzle + schema compuesto por módulo + migraciones
│   ├── auth/                   → puerto de autenticación + adaptador Better Auth
│   ├── events/                 → contratos de eventos + bus in-process
│   ├── validation/             → esquemas Zod compartidos (DTOs de API pública)
│   ├── api-client/             → cliente tipado (Hono RPC) consumido por web/mobile
│   ├── ui/                     → design system (Tailwind + shadcn), tokens
│   ├── i18n/                   → mensajes y utilidades de localización
│   └── config/                 → env schema (Zod), tsconfig y oxlint base
│
├── infra/                      → IaC, compose por entorno
├── scripts/                    → seeds, migraciones auxiliares
└── docs/                       → única raíz documental (ADR-0001), índice en docs/README.md
    ├── product/                 → visión, decisiones y reglas de producto
    ├── architecture/            → esta carpeta (+ decisions/ con los ADR)
    ├── execution/               → backlog, épicas, historias, task specs
    ├── development/             → flujo de trabajo, tracker, sesiones
    ├── implementation/          → guías, plantillas, runbooks
    └── archive/                 → material histórico (incluye el antiguo doc/)
```

## Estructura interna de un módulo (`modules/<nombre>/`)

```
modules/<nombre>/
├── domain/            → entidades, value objects, invariantes, eventos de dominio
│                         NO importa nada de infrastructure/ ni de packages/db
├── application/        → casos de uso (orquestación), puertos (interfaces)
│                          importa domain/, define interfaces que infrastructure/ implementa
├── infrastructure/      → repositorio Drizzle, adaptadores externos (email, storage, pagos)
│                           implementa los puertos de application/
├── presentation/         → router Hono, DTOs de entrada/salida (Zod)
│                            único lugar que ensambla domain+application+infrastructure
└── index.ts               → ÚNICO punto de entrada público del módulo
                              todo lo demás es privado — ver 11-acoplamiento/
```

**Regla de encapsulación**: ningún otro módulo, ni `apps/*`, importa desde `modules/x/domain`, `modules/x/application` o `modules/x/infrastructure` directamente. Solo desde `modules/x/index.ts` (`modules/x` como paquete de workspace, su punto de entrada declarado en su `package.json`).

## Qué va en `packages/` vs `modules/`

| Si el código... | Va en |
|---|---|
| Representa una regla de negocio o entidad de un dominio específico (Producto, Pedido, Historia) | `modules/` |
| Es un tipo/valor genérico reutilizable sin significado de negocio propio (Money, Slug, un `Result<T, E>`) | `packages/core` |
| Es infraestructura técnica compartida sin lógica de dominio (cliente de base de datos, bus de eventos) | `packages/` |

Si `packages/core` empieza a acumular lógica que solo tiene sentido para un dominio concreto, es una señal de fuga de dominio hacia el shared kernel — ver `11-acoplamiento/reglas-anti-acoplamiento.md`, regla 7.
