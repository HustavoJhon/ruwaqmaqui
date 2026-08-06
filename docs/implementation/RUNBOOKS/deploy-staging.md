# Runbook · Deploy a Staging

Sigue el pipeline ya definido en la Arquitectura Técnica (`ARQ §14`) y en `docs/execution/09-task-specifications/T19`–`T21`. Este runbook es la versión operativa de esos pasos.

## Secuencia

1. **Lint + typecheck + test + build** — el pipeline de CI (`.github/workflows/`) ya corre esto en cada PR. No se despliega nada que no haya pasado los cuatro checks en verde.
2. **Build de la imagen Docker** — multi-stage (`Dockerfile`), corre lint dentro del propio build (no se empaqueta código que no pasa el linter).
3. **Deploy automático a staging** tras merge a `main` (o el disparador que el pipeline defina).
4. **Aplicar migraciones pendientes** — como paso explícito, **antes** del corte de tráfico a la nueva versión, siguiendo el patrón expand/contract (`RUNBOOKS/migrations.md`). Nunca se aplica una migración incompatible con el código todavía corriendo.
5. **Verificar `/health`** tras el despliegue — no se considera exitoso hasta que responde `200` con todas las dependencias reportadas como disponibles.
6. **Aprobación manual** antes de repetir la secuencia hacia producción (`ARQ §14`).

## Checklist previo a cualquier deploy a staging

- [ ] El pipeline de CI está en verde para el commit exacto que se va a desplegar.
- [ ] Las migraciones pendientes (si las hay) siguen el patrón expand/contract.
- [ ] Se identificó cuál es la "última versión buena" actualmente en staging, por si hace falta `RUNBOOKS/rollback.md`.
- [ ] `/health` se verificará inmediatamente después del despliegue, no "más tarde".

## Referencias
- `ARQ §14` (pipeline CI/CD de la Arquitectura Técnica)
- `docs/execution/09-task-specifications/T19-github-actions.md`, `T20-postgres-en-ci.md`, `T21-gate-ci.md`
- `RUNBOOKS/migrations.md`, `RUNBOOKS/rollback.md`
