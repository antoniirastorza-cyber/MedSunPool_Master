# PROMPT PARA GEMINI - AUDIT COMPLETO Y REPARACIÓN POR FASES

**INSTRUCCIONES CRÍTICAS:**
- Este prompt es para AUDITAR y REPARAR la aplicación en tu espacio
- Se divide en 4 FASES
- CADA FASE debe completarse, verificarse y reportarse
- NO pasar a siguiente fase hasta que termines la anterior
- Responde EXACTAMENTE qué encontraste y qué hiciste

---

## 🎯 CONTEXTO GENERAL

**Situación actual:**
- Estructura duplicada: archivos en raíz Y en src/
- Nombres en español e inglés mezclados
- Redirecciones incompletas (archivos viejos con redirect al nuevo)
- Llamadas que NO saben a dónde ir exactamente
- Firestore tiene estructura EN ESPAÑOL (actualizada)

**Objetivo final:**
- Todo limpio en src/
- Cero redirecciones (todas las llamadas DIRECTO al archivo final)
- Nombres FINALES en español (productosService.ts, NO productService.ts)
- Informe de qué duplicados existían

---

## 📋 FASE 1: AUDITORÍA DE ESTRUCTURA Y DUPLICADOS

**Tu tarea: LISTAR Y ANALIZAR sin hacer cambios todavía**

### PASO 1.1: Audita carpetas en RAÍZ (fuera de src/)

En tu espacio, busca estas carpetas EN RAÍZ y dime EXACTAMENTE qué hay:

```
❓ /components - ¿Existe? ¿Cuántos archivos? ¿Cuáles son?
❓ /contexts - ¿Existe? ¿Cuántos archivos? ¿Cuáles son?
❓ /pages - ¿Existe? ¿Cuántos archivos? ¿Cuáles son?
❓ /services - ¿Existe? ¿Cuántos archivos? ¿Cuáles son?
❓ /hooks - ¿Existe? ¿Cuántos archivos? ¿Cuáles son?
❓ Otras carpetas NO en src/ - ¿Cuáles hay?
```

**Formato de respuesta esperado:**
```
✅ CARPETAS EN RAÍZ ENCONTRADAS:

/components (SÍ EXISTE):
  - Login.tsx
  - Sidebar.tsx
  - (otros archivos...)

/services (SÍ EXISTE):
  - productService.ts (versión INGLÉS)
  - authService.ts (versión INGLÉS)
  - (otros archivos...)

/contexts (SÍ EXISTE):
  - authContext.ts (versión INGLÉS)
  - (otros archivos...)

(continúa con las demás...)
```

### PASO 1.2: Audita archivos EN src/

Ahora, lista EXACTAMENTE qué hay en src/ en estas subcarpetas:

```
✅ src/components - Lista todos los archivos
✅ src/contexts - Lista todos los archivos
✅ src/pages - Lista todos los archivos (incluyendo subdirectorios)
✅ src/services - Lista todos los archivos
✅ src/hooks - Lista todos los archivos
✅ src/constants - Lista todos los archivos
```

### PASO 1.3: Identifica DUPLICADOS

Compara archivos en RAÍZ vs src/ y dame tabla:

```
ARCHIVO | EN RAÍZ | EN src/ | NOMBRE INGLÉS | NOMBRE ESPAÑOL | SITUACIÓN
---------|---------|---------|---------|---------|----------
Login | SÍ | SÍ | Login.tsx | --- | Mismo nombre ambos
Auth context | SÍ | SÍ | authContext.ts | AuthContext.tsx | Nombres diferentes
Product service | SÍ | SÍ | productService.ts | productosService.ts | Nombres diferentes
(continúa...)
```

### PASO 1.4: Busca REDIRECCIONES

En archivos en RAÍZ, busca si hay "export from" o "export * from":

```
❓ /services/productService.ts - ¿Tiene "export from productosService"?
❓ /services/authService.ts - ¿Tiene "export from"?
❓ /contexts/authContext.ts - ¿Tiene "export from AuthContext"?
(continúa con todos...)

Copia EXACTAMENTE el contenido de 2-3 archivos en RAÍZ que tengan redirecciones
```

### PASO 1.5: Reporte de FASE 1

Cuando termines, dame:

```
REPORTE FASE 1 - AUDITORÍA COMPLETADA:

CARPETAS DUPLICADAS EN RAÍZ (a eliminar):
- /components - ✅ Auditada - 5 archivos encontrados
- /services - ✅ Auditada - 8 archivos encontrados
- (continúa...)

ARCHIVOS DUPLICADOS (nombre inglés vs español):
1. productService.ts (RAÍZ) ↔ productosService.ts (src/)
2. clientService.ts (RAÍZ) ↔ clientesService.ts (src/)
(continúa...)

REDIRECCIONES ENCONTRADAS:
- /services/productService.ts → redirecciona a productosService.ts ✅
- /services/authService.ts → redirecciona a ??? ❌ (no está claro)
(continúa...)

ESTRUCTURA src/ CONFIRMADA LIMPIA:
✅ Todo en src/
✅ Nombres en español
✅ Subcarpetas correctas

SIGUIENTE PASO: Proceder a FASE 2 después de confirmación
```

---

## 🔍 FASE 2: AUDITAR IMPORTS Y REFERENCIAS

**Tu tarea: Encontrar TODOS los imports incorrectos en la app**

### PASO 2.1: Busca imports de RAÍZ

En todos los archivos en src/, busca imports que vayan a carpetas en RAÍZ:

```
❌ Busca estas LÍNEAS en TODOS los archivos de src/:

import ... from '../productService'
import ... from '../../services/productService'
import ... from '/services/productService'
import ... from 'services/productService' (sin @/)
import ... from '../../pages/...'
import ... from '../components/...'
import ... from '../../contexts/...'

Cuenta cuántas encuentras de CADA tipo
```

### PASO 2.2: Busca imports con alias @/ INCORRECTOS

```
❌ Busca imports que usan @/ pero apuntan a:

import ... from '@/services/productService' (debería ser productosService)
import ... from '@/contexts/authContext' (debería ser AuthContext)
import ... from '@/pages/admin/...' (verifica que path exacto existe)

Reporta CADA archivo que tenga esto + línea exacta
```

### PASO 2.3: Busca imports sin @/

```
❌ Busca imports que NO usan @/ pero están en src/:

import X from './services/productosService' (debería ser @/services/...)
import Y from '../contexts/AuthContext' (debería ser @/contexts/...)

Cuenta cuántas encuentras
```

### PASO 2.4: Reporte FASE 2

```
REPORTE FASE 2 - IMPORTS AUDITADOS:

IMPORTS DESDE RAÍZ (INCORRECTOS):
- Archivo: src/pages/CustomCalculator.tsx
  - Línea: import { productService } from '../../services/productService'
  - Debe ser: import { productService } from '@/services/productosService'
  - ¿Archivos encontrados así?: 12

IMPORTS CON @/ PERO NOMBRE INGLÉS:
- Archivo: src/components/Layout.tsx
  - Línea: import { AuthContext } from '@/contexts/authContext'
  - Debe ser: import { AuthContext } from '@/contexts/AuthContext'
  - ¿Archivos encontrados así?: 5

IMPORTS SIN @/ (DEBERÍAN USAR @/):
- Archivo: src/App.tsx
  - Línea: import App from './pages/Home'
  - Debe ser: import App from '@/pages/Home'
  - ¿Archivos encontrados así?: 8

RESUMEN:
- Total imports incorrectos encontrados: 25
- Total archivos afectados: 18
- Criticidad: CRÍTICA (app no funcionará si no se arreglan)

SIGUIENTE PASO: Proceder a FASE 3 después de confirmación
```

---

## 📝 FASE 3: AUDITAR MÉTODOS DE CÁLCULO Y ESTRUCTURA DE DATOS

**Tu tarea: Verificar que los métodos de cálculo de presupuestos están CORRECTOS**

### PASO 3.1: Audita servicios de CÁLCULO

En tu espacio, abre estos archivos y dime EXACTAMENTE qué hay:

```
✅ src/services/calculationMethodService.ts
   - ¿Existe? ¿Cuántas funciones tiene?
   - Lista TODAS las funciones
   - ¿Calcula superficie mojada? ¿Fórmula correcta?
   - ¿Calcula perímetro? ¿Fórmula correcta?
   - ¿Calcula volumen? ¿Fórmula correcta?

✅ src/services/productosService.ts
   - ¿Existe? 
   - ¿Tiene métodos para obtener productos por categoría?
   - ¿Tiene método para calcular precio según metodoCalculo?
   - ¿Qué categorías maneja?

✅ src/services/presupuestosService.ts
   - ¿Existe?
   - ¿Función para crear presupuesto?
   - ¿Función para calcular total?
   - ¿Función para aplicar descuentos?
   - ¿Función para calcular IVA?
```

### PASO 3.2: Verifica CATEGORÍAS Y PRODUCTOS

```
✅ En src/constants/ o src/services/, busca definición de:

CATEGORÍAS (¿En dónde están definidas?):
- piscinas_estandar
- recubrimientos (y subcategorías: liner, gresite, pintura, microcemento, porcelánico)
- coronaciones
- sistemas_limpieza
- tratamiento_agua
- bienestar_ocio
- construccion
- proteccion_casetas
- iluminacion
- climatizacion
- accesorios
- cubiertas
- escaleras
- otros
- sistemas_filtracion

¿Están TODAS documentadas en código?
¿Se puede hacer query a Firestore para obtenerlas?
```

### PASO 3.3: Verifica MÉTODOS DE CÁLCULO

```
✅ Para cada categoría, verifica si hay método de cálculo:

Ej: Recubrimientos
- ¿Función calcula superficie mojada?
- ¿Fórmula es: paredes (2*(largo*prof) + 2*(ancho*prof)) + suelo (largo*ancho)?
- ¿Multiplica por precio/m²?
- ¿Resultado es CORRECTO?

Ej: Coronaciones
- ¿Función calcula perímetro?
- ¿Fórmula es: 2*(largo + ancho)?
- ¿Multiplica por precio/ml?
- ¿Resultado es CORRECTO?

Ej: Impermeabilizaciones (NUEVA)
- ¿EXISTE método de cálculo para impermeabilizaciones?
- ¿O se calcula desde recubrimientos?
- ¿Las 5 opciones están consideradas? (liner, pintura, epoxi, ceramic, porcelánico)
- ¿Se suma al precio base o reemplaza?
- ¿CÓMO se elige impermeabilización? (dropdown en presupuesto)
```

### PASO 3.4: Verifica GUNITA + IMPERMEABILIZACIÓN

```
❓ CRÍTICO: Gunita y cómo se relaciona con impermeabilización

- ¿Existe como categoría "construccion" o como opciones dentro de recubrimientos?
- ¿Es PRE-proceso (se hace antes de impermeabilizar)?
- ¿O es alternativa a Liner (vaso hormigón vs vaso prefabricado)?
- ¿Si usuario selecciona "Gunita + Gresite" o "Gunita + Epoxi"?
- ¿Cómo se calcula el precio total?
- ¿DÓNDE está la lógica de esto?
```

### PASO 3.5: Reporte FASE 3

```
REPORTE FASE 3 - MÉTODOS DE CÁLCULO AUDITADOS:

FUNCIONES DE CÁLCULO ENCONTRADAS:
✅ calcularSuperficieMojada() - Existe - Fórmula CORRECTA
✅ calcularPerimetro() - Existe - Fórmula CORRECTA
❌ calcularPrecioRecubrimiento() - NO EXISTE - FALTA
✅ calcularPrecioCoronacion() - Existe - Fórmula CORRECTA

CATEGORÍAS DOCUMENTADAS EN CÓDIGO:
✅ piscinas_estandar - SÍ
✅ recubrimientos - SÍ
✅ coronaciones - SÍ
✅ sistemas_limpieza - SÍ
❌ impermeabilizaciones - NO (solo como subcategoría de recubrimientos)

IMPERMEABILIZACIONES - ESTRUCTURA:
- Liner: 5 opciones (0.75mm, 1.0mm, 1.5mm, armado, etc)
- Pintura: 3 opciones (Epoxi, Clorocaucho, Microcemento)
- Cerámico: 4 opciones (Gresite estándar, Gresite premium, Porcelánico 20x20, Porcelánico 30x60)
- TOTAL: 12 opciones de impermeabilización

¿CÓMO SE ELIGE?: FALTA ESPECIFICAR EN CÓDIGO
¿CÁLCULO DE PRECIO?: Superficie mojada × precio/m² ✅

GUNITA:
- ¿Es categoría "construccion"? SÍ
- ¿Precio cómo se calcula?: volumen hormigón × precio/m³
- ¿Se puede combinar con cualquier impermeabilización?: FALTA ESPECIFICAR

SIGUIENTE PASO: Proceder a FASE 4 después de confirmación
```

---

## ✅ FASE 4: VALIDACIONES Y REGLAS DE NEGOCIO

**Tu tarea: Verificar que las reglas de negocio están implementadas**

### PASO 4.1: Validaciones en PRESUPUESTO

```
❓ En presupuestosService.ts, busca/verifica:

✅ Validar cliente (nombre, email, teléfono):
   - ¿Existe validación de email?
   - ¿Existe validación de teléfono?
   - ¿Mensaje de error exacto?

✅ Validar piscina:
   - ¿No permite presupuesto sin piscina?
   - ¿Valida dimensiones (mín/máx)?
   - ¿Valida profundidad?

✅ Validar líneas de presupuesto:
   - ¿No permite presupuesto sin productos?
   - ¿Valida que cantidad > 0?
   - ¿Valida que precio > 0?

✅ Validar precios:
   - ¿No permite total < 0?
   - ¿No permite descuento > 100%?
   - ¿Valida que descuento < máximo permitido por rol?

Copia EXACTAMENTE el código de validaciones que encuentres
```

### PASO 4.2: Reglas por ROL

```
❓ En servicios de autorización o presupuestos, busca:

ADMIN:
- ¿Puede crear presupuesto? ¿SÍ?
- ¿Puede editar presupuesto de otros? ¿SÍ?
- ¿Puede aplicar descuento ilimitado? ¿SÍ?
- ¿Puede eliminar presupuesto? ¿SÍ?

MANAGER:
- ¿Puede crear presupuesto? ¿SÍ?
- ¿Puede editar solo sus presupuestos? ¿FALTA ESPECIFICAR?
- ¿Descuento máximo permitido? ¿15%?
- ¿Puede ver presupuestos de otros? ¿NO?

COMERCIAL/VENDEDOR:
- ¿Puede crear presupuesto? ¿SÍ?
- ¿Puede editar solo sus presupuestos? ¿FALTA ESPECIFICAR?
- ¿Descuento máximo permitido? ¿10%?

CLIENTE:
- ¿Puede ver solo sus presupuestos? ¿SÍ?
- ¿Puede crear presupuesto? ¿NO?
- ¿Puede editar presupuesto? ¿NO?

Copia código de las reglas que encuentres
```

### PASO 4.3: Cálculo de DESCUENTOS

```
❓ En presupuestosService.ts, busca función de descuento:

¿Cómo se APLICA descuento?
- Línea por línea
- Total general
- Ambos

¿Cómo se CALCULA IVA?
- Antes del descuento
- Después del descuento
- Por línea

¿Hay descuentos por VOLUMEN?
- ¿Si compro 2 piscinas 10×5m (100m³ total)?
- ¿Hay descuento automático?
- ¿Cuál es la tabla?
- FALTA especificar si existe

Copia EXACTAMENTE cómo se calcula en código
```

### PASO 4.4: ESTADO DEL PRESUPUESTO

```
❓ Estados posibles:

- borrador
- enviado
- aceptado
- rechazado
- pagado
- cancelado

¿Transiciones permitidas?
- borrador → enviado ✓
- borrador → aceptado ✓
- enviado → aceptado ✓
- enviado → rechazado ✓
- aceptado → pagado ✓
- Cualquier estado → cancelado ✓

¿Hay cambios IRREVERSIBLES?
- ¿Pagado no puede volver a borrador?
- ¿Cancelado no puede reactivarse?

Dime EXACTAMENTE qué estados hay y transiciones permitidas en código
```

### PASO 4.5: Reporte FINAL FASE 4

```
REPORTE FASE 4 - VALIDACIONES Y REGLAS:

VALIDACIONES ENCONTRADAS:
✅ Email - Válida formato ✓
✅ Teléfono - Válida formato ✓
❌ Cantidad - NO VALIDA cantidad > 0 ❌ CRÍTICO
❌ Precio - NO VALIDA precio > 0 ❌ CRÍTICO

REGLAS POR ROL IMPLEMENTADAS:
✅ ADMIN - Acceso total ✓
✅ MANAGER - Acceso limitado ✓
❌ COMERCIAL - FALTA IMPLEMENTAR ❌ CRÍTICO
❌ CLIENTE - Acceso limpio ✓

CÁLCULO DE DESCUENTOS:
✅ Descuento total general - Implementado ✓
❌ Descuento por volumen - NO EXISTE ❌ FALTA
❌ Descuento por línea - NO EXISTE ❌ FALTA

ESTADOS DE PRESUPUESTO:
✅ Estados definidos: borrador, enviado, aceptado, rechazado, pagado ✓
✅ Transiciones controladas ✓

---

## 🎯 RESUMEN CRÍTICO FINAL

Después de completar TODAS las 4 FASES, dame resumen:

```
ARQUITECTURA:
- Carpetas en RAÍZ para eliminar: [lista]
- Archivos duplicados (inglés/español): [lista]
- Redirecciones rotas encontradas: [cantidad]

IMPORTS:
- Imports incorrectos encontrados: [cantidad]
- Archivos afectados: [lista]
- Criticidad: ALTA/CRÍTICA

CÁLCULOS:
- Métodos de cálculo correctos: [lista]
- Métodos que FALTAN: [lista]
- Impermeabilizaciones: Implementadas ✓/✗
- Gunita: Implementada ✓/✗

REGLAS DE NEGOCIO:
- Validaciones completas: ✓/✗
- Reglas por rol: ✓/✗
- Descuentos: ✓/✗
- Estados presupuesto: ✓/✗

CRITICIDAD GENERAL: BAJA / MEDIA / ALTA / CRÍTICA

SIGUIENTE ACCIÓN: Yo te daré instrucciones de REPARACIÓN basado en estos hallazgos
```

---

## 📌 INSTRUCCIONES PARA TI (USER)

Cuando Gemini termine cada FASE:
1. LEE el reporte completo
2. VERIFICA que sea correcto (abre archivos si necesitas)
3. APRUEBA o SOLICITA CORRECCIONES en ese reporte
4. Cuando esté correcto, dime: "FASE [N] APROBADA - Procede a FASE [N+1]"

**NO HAGAS CAMBIOS hasta que termine TODAS las 4 FASES.**

Después, crearemos PROMPT DE REPARACIÓN con pasos exactos de QUÉ CAMBIAR y CÓMO.

---

**¿LISTO? Copia TODO esto y envía a Gemini. Comienza por FASE 1.**
