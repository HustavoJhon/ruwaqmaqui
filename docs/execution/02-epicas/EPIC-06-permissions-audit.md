# EPIC-06 · Permissions & Audit básico

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-02
**Objetivo de negocio:** toda acción de un Moderador o Administrador sobre contenido o cuenta ajena debe quedar registrada sin excepción (`DOM §11`, invariante 12). Sin esta épica, ninguna decisión de Trust & Safety o Moderación (Fase 1) tiene sustento de auditoría.
**Trazabilidad:** `ARQ §09(RBAC/ABAC)` `DOM §11` `GOV §05(Auditoría)`

## Features

### FEAT-06.1 · RBAC base

#### US-06.1.1 · Roles base del sistema
Como equipo técnico, quiero roles base (Visitante, Cliente, Artesano, Moderador, Trust & Safety, Administrador), para controlar el acceso a acciones sensibles desde el primer endpoint protegido.

**Criterios de aceptación**
- Given un usuario sin rol elevado, when intenta acceder a una acción de Moderación, then recibe 403.
- Given un usuario con rol Trust & Safety, when accede a las acciones de verificación (`EPIC-05`), then puede operarlas.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-02
**Trazabilidad:** `ARQ §09` `GOV §01(Roles de gobernanza)`

### FEAT-06.2 · Bitácora de auditoría

#### US-06.2.1 · Registro append-only de acciones sensibles
Como Administrador, quiero que toda acción de moderación/verificación quede registrada de forma append-only e inmutable, para poder auditar cualquier decisión posteriormente.

**Criterios de aceptación**
- Given una decisión de verificación o moderación, when se ejecuta, then se crea una entrada de auditoría con actor, acción, recurso y timestamp.
- Given una entrada de auditoría existente, when se intenta modificarla o borrarla por cualquier vía, then la operación es rechazada a nivel de esquema/permiso, no solo de UI.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-06.1.1
**Trazabilidad:** `DOM §11(invariante 12)` `GOV §05`

## Checklist técnico (EPIC-06)

- [ ] Tabla de auditoría sin permisos de `UPDATE`/`DELETE` a nivel de base de datos para los roles de aplicación
- [ ] Middleware de autorización centralizado, no verificaciones de rol dispersas por endpoint
- [ ] Cobertura de test para al menos un intento de bypass de rol por historia crítica

## Checklist QA (EPIC-06)

- [ ] Un usuario sin rol de Moderador no puede ejecutar acciones de moderación ni desde la API directamente (no solo desde la UI)
- [ ] Una entrada de auditoría no puede eliminarse desde ninguna vía de la aplicación
