# MedSunPool Master — Estado Actual (Golden Master)

Base consolidada limpia creada a partir de `MedSunV4/medsunpool-pwa V3 - copia` (iteración más avanzada) más la documentación técnica de Gunita/Armadura e Impermeabilizaciones rescatada de `medsunpool-v2`.

> **Estado:** Repositorio limpio sin secretos de Admin SDK ni logs residuales, compilable y listo para ejecutar hitos de consolidación funcional.  
> **Política de datos:** No se ha ejecutado ningún despliegue ni escritura sobre las 48 colecciones vivas en Firestore (`medsunpool-app`).

---

## 1. Stack Bloqueado (No actualizar a React 19)

| Tecnología | Versión exacta | Notas |
| :--- | :--- | :--- |
| React / React DOM | `18.3.1` | Alineado con R3F v8 y `react-konva` v18 |
| TypeScript | `~5.8.2` | `tsc --noEmit` con 0 errores |
| Vite | `^6.2.0` | Configuración en `vite.config.mts` |
| Three.js / R3F / Drei | `0.164.1` / `8.16.6` / `9.105.6` | Visores `Pool3DViewerFinal`, `PoolViewer3D`, `Stair3DViewer` |
| Konva / React-Konva | `9.3.18` / `18.2.10` | Editor 2D (`PoolEditor2D`) |
| Tailwind CSS | `^3.4.1` | Compilado localmente (`postcss.config.mjs`) |
| Firebase Web SDK | `^12.6.0` | Auth, Firestore y Storage |
| Firebase Cloud Functions | `functions/` (Node 20, `firebase-functions@^7.0.2`) | Función callable `createUser` |
| IA Generativa | `@google/genai@^1.30.0` | Gemini Chat/Vision/Image/Thinking + Veo + Live |
| Exportación / Testing | `jspdf@^2.5.1`, `xlsx@^0.18.5`, `jest@^30.2.0` | PDF, Excel/CSV y tests unitarios |

---

## 2. Estructura del Proyecto

```text
MedSunPool_Master/
├── .env.example                 # Plantilla de variables públicas Firebase + Gemini
├── .env.local                   # Configuración web medsunpool-app (IGNORADO en Git)
├── .firebaserc                  # Proyecto por defecto: medsunpool-app
├── .gitignore                   # Blindado contra .env*, serviceAccount*, logs y builds
├── firebase.json                # Hosting (dist), Firestore (europe-southwest1), Functions
├── firestore.rules              # Borrador endurecido (PENDIENTE DE REVISIÓN Y DESPLIEGUE MANUAL)
├── firestore.indexes.json       # Índices compuestos de Firestore
├── index.html                   # Entrada Vite + fuente Inter + manifest PWA
├── package.json                 # Dependencias y scripts principales
├── docs/
│   └── referencia/              # Auditoría Fase 1 + tablas Gunita e Impermeabilizaciones
├── functions/                   # Cloud Functions (TypeScript -> Node 20)
├── public/                      # Iconos PWA, splash screens y logo
├── scripts/                     # Scripts de auditoría/migración (sin credenciales JSON)
└── src/
    ├── App.tsx                  # Enrutador principal (HashRouter)
    ├── components/              # UI, dashboards, 2D/3D, escaleras, climatización, etc.
    ├── constants/               # FIRESTORE_COLLECTIONS
    ├── contexts/                # AuthContext
    ├── features/                # Módulo presupuestos V3 (wizard 14 pasos + Konva/3D), playas, jacuzzis
    ├── hooks/                   # useFiltrationGroups
    ├── pages/                   # Páginas admin y features
    ├── services/                # Servicios Firestore, Gemini, PDF, Excel y calculadoras técnicas
    ├── types/                   # Contratos modulares (climatización, iluminación, limpieza, escaleras...)
    └── utils/                   # Validaciones
```

---

## 3. Comandos Exactos

### Aplicación Web (raíz)
```powershell
npm install          # Instalar dependencias
npm run dev          # Servidor de desarrollo Vite (puerto 3000)
npx tsc --noEmit     # Verificación estricta de tipos TypeScript
npm run build        # Compilación de producción en dist/
npm test             # Ejecutar tests unitarios (Jest)
npm run lint         # Verificar ESLint
```

### Cloud Functions (`functions/`)
```powershell
cd functions
npm install          # Instalar dependencias de Cloud Functions
npm run build        # Compilar TypeScript a functions/lib/
```

### Firebase CLI (solo cuando decidas revisar o desplegar manualmente)
```powershell
npx -y firebase-tools@latest login:use antoni.irastorza@gmail.com
npx -y firebase-tools@latest projects:list
```

---

## 4. Conexión a Firebase (`medsunpool-app`)

- **Proyecto configurado:** `medsunpool-app` (`Project #830769934267`, región Firestore `europe-southwest1`).
- **Cuenta CLI autorizada:** `antoni.irastorza@gmail.com`.
- **Estado de la base de datos:** 48 colecciones raíz activas en lectura; 0 despliegues ni escrituras ejecutadas durante la creación de este Golden Master.

---

## 5. Acciones Manuales Requeridas (Antes de Producción)

1. **Rellenar `GEMINI_API_KEY` en `.env.local`:**
   - Abrir `.env.local` y añadir tu clave real en `GEMINI_API_KEY=` para activar `PoolDesigner`, `TerrainAnalyzer`, `VeoStudio`, `FloatingChat`, `AdminInsights` y `LiveAssistant`.
2. **Revisar y probar `firestore.rules` antes de desplegar manualmente:**
   - El archivo `firestore.rules` incluido en este repositorio es un **borrador endurecido** que cierra la escalada de privilegios en `/usuarios/{userId}` y cubre explícitamente todas las colecciones vivas y futuras.
   - Verifica primero en local o con `--dry-run` (`npx -y firebase-tools@latest deploy --only firestore:rules --dry-run`) y comprueba que los usuarios administradores reales en `usuarios` tengan `rol: 'admin'` y `activo: true` antes de ejecutar un despliegue manual.
3. **Rotar la clave Service Account antigua del repositorio original:**
   - En la carpeta antigua (`MEDSUUN`) existían archivos `medsunpool-firebase.json` y `serviceAccountkey.json` (e historial Git antiguo) para `firebase-adminsdk-fbsvc@medsunpool-app.iam.gserviceaccount.com`.
   - Se recomienda revocar esa clave privada desde Google Cloud Console / IAM y generar una nueva únicamente si vas a ejecutar scripts administrativos en local (manteniéndola siempre fuera del repositorio).

---

## 6. Guía paso a paso para activar Storage, Cloud Functions y publicar en internet

### Paso 1: Activar y publicar las reglas de Firebase Storage (`storage.rules`)
1. Entra en [Firebase Console](https://console.firebase.google.com/) → proyecto **`medsunpool-app`** → **Storage** y verifica que el bucket esté inicializado (si te pide crearlo, elige la misma región `europe-southwest1`).
2. Publica únicamente las reglas de almacenamiento desde tu terminal:
   ```powershell
   npx -y firebase-tools@latest deploy --only storage --project medsunpool-app
   ```
3. Con ello quedarán activas las rutas autenticadas definidas en `storage.rules` (`/presupuestos_media/{userId}/...`, `/presupuestos/...`, `/terrenos/...`, `/productos/...`, `/recursos/...`) con límite de 10 MB por imagen.

### Paso 2: Guardar `GEMINI_API_KEY` como secreto en servidor y desplegar Cloud Functions
1. Asegúrate de tener tu clave real guardada como secreto de Firebase Functions (nunca en el código cliente ni en `dist/`):
   ```powershell
   npx -y firebase-tools@latest functions:secrets:set GEMINI_API_KEY --project medsunpool-app
   ```
2. Compila y despliega las Cloud Functions (incluyendo `createUser` y el proxy seguro `geminiAnalyzeTerrain`, `geminiIntegratePool`, `geminiGeneratePoolDesign`, `geminiChat`, `geminiFindLocations` y `geminiBusinessInsights`):
   ```powershell
   npm --prefix functions run build
   npx -y firebase-tools@latest deploy --only functions --project medsunpool-app
   ```
   *(Nota: Cloud Functions v2 con secretos requiere el plan Blaze en Firebase).*

### Paso 3: Compilar la PWA sin claves privadas y publicar en Firebase Hosting
1. Genera la compilación limpia de producción (Vite fuerza automáticamente `USE_GEMINI_PROXY='true'`, omite `GEMINI_API_KEY` del bundle `dist/` y genera el Service Worker `dist/sw.js` + `manifest.webmanifest`):
   ```powershell
   npm run build
   ```
2. Opcionalmente prueba la PWA instalada en local antes de subir:
   ```powershell
   npm run preview
   ```
3. Publica el sitio web y las reglas de Firestore cuando decidas salir a producción:
   ```powershell
   npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project medsunpool-app
   ```
