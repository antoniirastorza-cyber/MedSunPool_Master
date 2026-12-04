# Changelog

## [1.1.0] - 2026-01-22

### 🚀 Phase 3 Verification & Validation

- **Validación Estricta Implemetada**:
  - Creado `src/services/componentesService.ts` con lógica de validación por volumen de piscina.
  - Integrado en `AdminEquipamiento.tsx` para feedback visual en tiempo real.
  - Tests unitarios (`src/services/__tests__/componentesService.test.ts`) pasando correctamente.

### 🛠️ Fixes & Refactors

- **Reparación ConfigGeneral.tsx**:
  - Reconstrucción completa del archivo corrupto.
  - Solucionado error de compilación `TS2345` (falta de propiedad `porcentaje` en `MetodoPago`).
- **Configuración de Tests**:
  - Solucionado problema de imports en tests unitarios (mock de Firebase).

### 🔍 Auditoría de Datos (Resultados)

- ✅ **Duplicados**: 0 encontrados en `equipamiento_basico`.
- ✅ **Referencias**: 35/35 referencias válidas en `grupos_filtracion`.
- ✅ **Estructura**: Colección obsoleta `componentes_filtracion` confirmada vacía/eliminada.

## [1.0.0] - 2024-05-22

### 🔥 Breaking Changes

- **Reorganización de Firestore**: Se ha eliminado la colección `componentes_filtracion`.
- **Referencias en Grupos**: Los grupos de filtración ahora usan `componentes_vinculados` con referencias `{ coleccion, componente_id }` en lugar de duplicar datos.
- **Validación Estricta**: Se impide la selección de bombas o filtros incompatibles con el volumen de la piscina.

### ✨ Nuevas Características

- **Admin UI**: Nueva pestaña "Otros" para gestión de catálogo universal.
- **Validación**: Feedback visual inmediato (✨) cuando un componente es válido.
- **Limpieza Automática**: Scripts de migración y limpieza de datos obsoletos.

### 🐛 Bug Fixes

- Corregido error de tipos en `ProductImage` (propiedad `isPrimary` -> `principal`).
- Resuelto error de compilación por falta de iconos en `lucide-react`.
- Eliminados duplicados en `equipamiento_basico`.

### 🛡️ Seguridad y Mantenimiento

- Auditoría de colecciones implementada.
- Verificación de integridad referencial.
