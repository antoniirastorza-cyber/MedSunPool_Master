# Roadmap de Hitos Técnicos — MedSunPool Master

Plan de consolidación incremental sobre la base limpia `MedSunPool_Master`, diseñado para resolver todas las brechas detectadas en la auditoría de Fase 1 (`docs/referencia/AUDITORIA_CONSOLIDACION_PISCINAS.md`) sin provocar regresiones.

---

## Hito 1 — Seguridad, Contratos de Datos y Despliegue Validado
**Objetivo:** Blindar el acceso a datos, eliminar la dualidad de modelos y asegurar claves API.

- [ ] **Rotación de Service Account y proxy Gemini**: Revocar en GCP la clave antigua expuesta en el repo legado; mover las llamadas de `@google/genai` desde `src/services/gemini.ts` hacia Cloud Functions (`functions/src/index.ts`) para no exponer `GEMINI_API_KEY` en el navegador.
- [ ] **Validación y despliegue manual de `firestore.rules`**: Probar con emulador / `--dry-run` las reglas endurecidas (cierre de auto-asignación de roles en `/usuarios/{userId}`, auditoría append-only, cobertura de las 48+ colecciones) y migrar `notificacionesService.notifyEvent()` a Cloud Functions para restringir lectura de `/usuarios` a dueño/admin.
- [ ] **Unificación de contratos TypeScript**:
  - Consolidar `PiscinaPersonalizadaPayload` (`src/types.ts`) y `Presupuesto` (`src/features/presupuestos/types/presupuestos.ts`) en un único esquema tipado.
  - Normalizar dimensiones (`profundidadMin`/`profundidadMax` vs `profundidad_minima`/`profundidad_maxima`).
  - Alinear estados entre `QuoteManager.tsx` (`Borrador`/`Pendiente`/`Aceptado Cliente`) y `AdminAprobacion.tsx` (`BORRADOR`/`EN_REVISION`/`APROBADO`).

---

## Hito 2 — Motor Económico Unificado y Wizard `/presupuestos` 100% Real
**Objetivo:** Hacer operativo de punta a punta el flujo completo de presupuestación y sus partidas técnicas.

- [ ] **Reparar `PresupuestosContext.tsx`**: Completar `calculateTotal()` sumando estructura/vaso (`preciosBaseService`), recubrimiento (`m² * precio`), coronación (`ml * precio`), cubierta, escaleras, jacuzzis, playas y sobrecostes de terreno.
- [ ] **Corregir navegación del wizard (`src/pages/presupuestos/index.tsx`)**:
  - Corregir `BifurcacionSelector.tsx` para que el flujo `producto_suelto` aterrice en el paso correcto del carrito (y no en pantalla en blanco).
  - Unificar indicador `"Paso X de 14"` y añadir botón de avance desde `GeneradorIA` (paso 13) hacia `RevisionPresupuesto` (paso 14).
- [ ] **Conectar selectores a Firestore**: Sustituir listas hardcodeadas en `SelectorPlayas.tsx`, `SelectorJacuzzis.tsx` y `SelectorCubierta.tsx` por `playasService`, `jacuzzisService` y la colección `cubiertas`.
- [ ] **Partidas de Excavación, Gunita/Armadura e Impermeabilización**: Implementar cálculo de excavación (m³ + factor de esponjamiento), hormigón gunitado/armadura e impermeabilización usando las tablas rescatadas en `docs/referencia/` (`TABLA-GUNITA-ARMADURA-ESTRUCTURA.md`, `TABLA-IMPERMEABILIZACIONES-COMPLETA.md`, `GUIA-IMPERMEABILIZACIONES-vs-GUNITA.md`).
- [ ] **Alinear `pdfService.ts` y `geometryHelpers.ts`**: Adaptar `generarPdfPresupuesto()` al esquema unificado con catálogo real y añadir el `case 'romana'` faltante en `calculatePerimeter()`.
- [ ] **Consolidar puntos de entrada**: Unificar `/calculator` (`CustomCalculator.tsx`), `/configurador-pro` y `/presupuestos` eliminando cálculos incompletos en `CustomCalculator`.

---

## Hito 3 — Visor 3D Unificado, Texturas Reales y Editor 2D Interactivo
**Objetivo:** Convertir la vista 3D y el plano 2D en herramientas fieles de visualización comercial.

- [ ] **Consolidar visor 3D único**: Fusionar `Pool3DViewerFinal.tsx` (coronación hueca), `PoolViewer3D.tsx`/`PoolShell.tsx` (13 formas + elementos colocados) y `Stair3DViewer.tsx` (escaleras detalladas), reemplazando el stub `Modelo3D.tsx` del wizard.
- [ ] **Carga real de texturas y materiales PBR**: Conectar `textureUrl` (recubrimiento) y `copingUrl` (coronación) mediante `useTexture` con repetición UV (`RepeatWrapping`) y ajuste de color del agua.
- [ ] **Geometría de fondo con pendiente real**: Generar malla de suelo inclinada según `profundidadMin` → `profundidadMax` y `tipoFondo` (`plano`, `inclinado`, `cuchara`).
- [ ] **Editor 2D Konva interactivo (`PoolEditor2D.tsx`)**: Habilitar arrastre, rotación, selección y snapping de escaleras, focos LED, skimmers y boquillas sincronizados en tiempo real con `PoolViewer3D`.
- [ ] **Iluminación 3D offline**: Sustituir `<Environment preset="city" />` (CDN externo) por HDRI/luces procedurales autoalojados en `public/`.

---

## Hito 4 — Fotografía del Terreno, Superposición e IA Real
**Objetivo:** Conectar la captura del terreno con análisis real, superposición visual y generación multimodal.

- [ ] **Análisis real de terreno en el wizard**: Reemplazar `analizarTerrenoSimulado` en `CargadorFotoTerreno.tsx` por `analyzeTerrainMedia()` (`gemini.ts`) + subida real de imágenes a Firebase Storage (eliminando URLs `blob:` efímeras).
- [ ] **Superposición visual de piscina sobre foto del terreno**: Construir compositor interactivo en Konva / Three.js con cámara transparente sobre la foto del cliente (escala, rotación, perspectiva/inclinación y recorte) antes de exportar o refinar con IA.
- [ ] **Render fotorrealista y vídeo reales en `GeneradorIA.tsx`**: Sustituir el `setTimeout(3000)` por `generatePoolDesign`, `editPoolImage` (usando la foto compuesta como base) y `animatePoolImage` / Veo (`MediaGenerator.tsx`).
- [ ] **Completar `LiveAssistant.tsx`**: Implementar decodificación y reproducción de audio PCM entrante en `onmessage` y actualizar nombres de modelos `-preview` a versiones estables soportadas.

---

## Hito 5 — PWA Real, Persistencia Offline, Limpieza y Testing
**Objetivo:** Garantizar experiencia instalable fiable, calidad de código y cobertura de pruebas.

- [ ] **Service Worker y assets PWA reales**: Integrar `vite-plugin-pwa`, añadir estrategia de caché offline y regenerar los 31 iconos de `public/` a sus dimensiones reales exactas (actualmente todos son copias de 119.949 bytes).
- [ ] **Persistencia de borradores locales**: Guardar automáticamente borradores del configurador/wizard en `localStorage` o IndexedDB ante recargas o pérdida de cobertura en obra.
- [ ] **Saneamiento de dependencias y código muerto**: Retirar `UserManager.tsx` (duplicado de `UserManagement.tsx`), `SceneTest.tsx`, y evaluar reemplazo de `xlsx@^0.18.5` por `exceljs` por seguridad.
- [ ] **Cobertura de tests**: Ampliar suite Jest (cálculos de geometría, presupuesto total, Gunita/Impermeabilización, escaleras, climatización, iluminación) y añadir pruebas E2E de flujo completo de presupuesto.
