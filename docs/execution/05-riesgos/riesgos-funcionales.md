# Riesgos Funcionales (Fase 0 + Fase 1)

Riesgos de que lo construido no cumpla la intención de negocio/producto, aunque el código funcione técnicamente sin errores.

| Riesgo | Épica afectada | Probabilidad | Impacto | Mitigación |
|---|---|---|---|---|
| Verificación Nivel 1/2 implementada con criterios ambiguos o inconsistentes entre revisores, sin que exista todavía el Consejo Cultural para casos límite | EPIC-05 | Alta | Alto | Documentar criterios objetivos mínimos con el equipo de Trust & Safety antes de abrir solicitudes reales — no improvisar caso por caso |
| Moderación de contenido culturalmente sensible sin el Consejo Asesor Cultural (que es de Fase 4, `BP §07`) | EPIC-13 | Alta | Alto | En Fase 1, cualquier caso ambiguo se escala manualmente al equipo fundador, nunca se decide unilateralmente por un Moderador — dejar esto explícito en el playbook interno |
| Content Authoring tratado en la práctica como funcionalidad secundaria por presión de calendario, aunque el Blueprint lo declare co-requisito | EPIC-07 | Media | Crítico | Ningún artesano se considera "listo para vender" sin al menos una Historia o Proceso publicados — aplicar como gate de producto, no solo de desarrollo |
| UX de verificación se siente burocrática en vez de generar confianza (fricción ya identificada en `BP §04`) | EPIC-05 | Media | Medio | Explicar en el propio flujo por qué existe cada paso, validar con al menos un artesano real antes del lanzamiento (beta cerrada, `BP §09`) |
| Lanzamiento sin ningún artesano real habiendo participado en el diseño del flujo de onboarding | EPIC-03, EPIC-05, EPIC-07, EPIC-08 | Alta si no se planifica explícitamente | Crítico | Recomendación explícita del Blueprint (`BP §09`): beta cerrada con artesanos reales antes del lanzamiento público completo |
| Reseñas evidenciales perciben como insuficientes (muy pocas al inicio) y generan desconfianza en vez de confianza | EPIC-10 | Media | Medio | Comunicar explícitamente por qué las Reseñas son escasas al inicio (evidenciales, no compradas) en vez de ocultar el conteo bajo |
| Panel de Administración (EPIC-14) prioriza mal la severidad real de los casos, replicando la fricción ya identificada en el journey de Administrador (`BP §04`) | EPIC-14 | Media | Medio | Validar la priorización con quien realmente va a operar el panel, no solo con criterio de diseño abstracto |
