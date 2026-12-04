# GUÍA CRÍTICA: IMPERMEABILIZACIONES vs GUNITA + ESTRUCTURA DE PISCINA

**LEER ANTES DE PASAR A FASE 3**

Este documento aclara la confusión entre:
- Estructura de piscina (Gunita)
- Impermeabilización de piscina
- Cómo se combinan en el presupuesto

---

## 🏗️ ANATOMÍA DE UNA PISCINA

```
┌─────────────────────────────────────────┐
│   SUPERFICIE (Corona/Coronación)        │ ← Coronaciones (borde, 30€/ml)
│                                         │
├─────────────────────────────────────────┤
│   IMPERMEABILIZACIÓN (Recubrimiento)    │ ← Liner, Pintura, Gresite (45€/m²)
│   - Protege el agua                     │
│   - Evita filtraciones                  │
│   - Se ve desde dentro                  │
├─────────────────────────────────────────┤
│   VASO/ESTRUCTURA (Gunita o Prefab)     │ ← Gunita (85€/m³) o Prefabricado
│   - Contiene la forma                   │
│   - Hormigón armado                     │
│   - NO se ve (cubierto por recubrimiento)
│                                         │
└─────────────────────────────────────────┘
```

---

## 🎯 DIFERENCIAS CRÍTICAS

### GUNITA (Estructura/Vaso)

**¿QUÉ ES?**
- Material: Hormigón armado proyectado
- Función: Forma la estructura de la piscina
- Ubicación: DEBAJO de la impermeabilización
- Se ve: NO (está cubierto por impermeabilización)

**CÁLCULO:**
```
Volumen = largo × ancho × profundidad media
Precio = volumen × precio_por_m³

Ej: Piscina 10×5m, prof media 1.8m
Volumen = 10 × 5 × 1.8 = 90 m³
Precio Gunita = 90 × 85€/m³ = 7,650€
```

**TIPOS DE ESTRUCTURA:**
1. **Gunita (hormigón proyectado)** - Construcción manual, forma libre
2. **Hormigón colado** - Encofrado previo, forma predefinida
3. **Estructura prefabricada** - Paneles metálicos/hormigón listos
4. **Vaso rígido** - Piscinas pequeñas/medianas

**COMBINACIONES PERMITIDAS:**
✅ Gunita + cualquier impermeabilización
✅ Hormigón colado + cualquier impermeabilización
✅ Prefabricado + cualquier impermeabilización

**INFLUENCIA EN OTRAS CATEGORÍAS:**
- Gunita afecta: Tiempo de instalación, complejidad
- Gunita NO afecta: Impermeabilización, coronaciones, sistemas

---

### IMPERMEABILIZACIÓN (Recubrimiento)

**¿QUÉ ES?**
- Material: Liner, Pintura, Azulejos, etc.
- Función: Sella la piscina, impide filtraciones
- Ubicación: ENCIMA de la estructura (Gunita)
- Se ve: SÍ (lo que ven dentro del agua)

**5 OPCIONES PRINCIPALES:**

1. **LINER PVC (Membrana)**
   - Grosor: 0.75mm, 1.0mm, 1.5mm
   - Precio: 28-65€/m²
   - Durabilidad: 10-25 años
   - Cálculo: Superficie mojada × precio/m²

2. **PINTURA**
   - Tipos: Epoxi, Clorocaucho, Microcemento
   - Precio: 70-120€/m²
   - Durabilidad: 6-15 años
   - Cálculo: Superficie mojada × precio/m²

3. **GRESITE/MOSAICO CERÁMICO**
   - Tamaño: 2.5×2.5cm estándar
   - Precio: 55-85€/m²
   - Durabilidad: 25-30 años
   - Cálculo: Superficie mojada × precio/m²

4. **PORCELÁNICO**
   - Tamaño: 20×20cm, 25×25cm, 30×60cm
   - Precio: 75-110€/m²
   - Durabilidad: 25-30 años
   - Cálculo: Superficie mojada × precio/m²

5. **MICROCEMENTO (Resina)**
   - Grosor: 2-3mm
   - Precio: 85-135€/m²
   - Durabilidad: 10-15 años
   - Cálculo: Superficie mojada × precio/m²

**CÁLCULO SUPERFICIE MOJADA:**
```
Para piscina rectangular 10×5m, prof media 1.8m:

Paredes = 2×(largo×prof) + 2×(ancho×prof)
        = 2×(10×1.8) + 2×(5×1.8)
        = 36 + 18
        = 54 m²

Suelo = largo × ancho = 10 × 5 = 50 m²

Total superficie mojada = 54 + 50 = 104 m²

Precio Gresite a 45€/m²:
= 104 × 45 = 4,680€
```

---

## 💰 EJEMPLO COMPLETO DE PRESUPUESTO

### Caso: Cliente quiere piscina 10×5m

**PASO 1: Elegir ESTRUCTURA (Gunita)**
```
Tipo: Gunita (Hormigón proyectado)
Volumen: 10 × 5 × 1.8 = 90 m³
Precio: 90 × 85€/m³ = 7,650€ ✅
```

**PASO 2: Elegir IMPERMEABILIZACIÓN**
```
Opción A - Liner PVC (Económico):
Superficie: 104 m²
Precio: 104 × 35€/m² = 3,640€ ✅

Opción B - Gresite (Clásico - MÁS RECOMENDADO):
Superficie: 104 m²
Precio: 104 × 45€/m² = 4,680€ ✅

Opción C - Porcelánico (Premium):
Superficie: 104 m²
Precio: 104 × 95€/m² = 9,880€ ✅
```

**PASO 3: Elegir CORONACIÓN**
```
Material: Piedra natural (Travertino)
Perímetro: 2×(10+5) = 30 ml
Precio: 30 × 85€/ml = 2,550€ ✅
```

**PASO 4: PRESUPUESTO TOTAL (Ejemplo con Gresite)**
```
Gunita                    7,650€
Impermeabilización        4,680€
Coronación                2,550€
──────────────────────────────
Subtotal                 14,880€
Descuento (5%)            -744€
──────────────────────────────
Subtotal con descuento   14,136€
IVA (21%)                2,969€
──────────────────────────────
TOTAL                    17,105€ ✅
```

---

## 🔄 CÓMO SE IMPLEMENTA EN LA APP

### En FIRESTORE (estructura de datos):

```
Colecciones:
- categorias
  - categoria: "construccion"
    - productos:
      - Gunita (hormigón proyectado)
      - Hormigón colado
      - Prefabricado
      
  - categoria: "recubrimientos" (IMPERMEABILIZACIONES)
    - subcategorias:
      - liner
        - Liner 0.75mm
        - Liner 1.0mm
        - Liner 1.5mm
      - pintura
        - Epoxi
        - Clorocaucho
        - Microcemento
      - ceramico
        - Gresite estándar
        - Gresite premium
        - Porcelánico 20×20
        - Porcelánico 30×60
```

### En UI (Interfaz de usuario):

**Paso 1: Crear presupuesto**
```
1. Seleccionar cliente
2. Seleccionar piscina (tamaño)
3. ⬅️ AQUÍ: Elegir ESTRUCTURA
   → Dropdown: "Tipo de construcción"
   → Opciones: Gunita / Hormigón / Prefabricado
   → Calcula automáticamente volumen
   
4. ⬅️ AQUÍ: Elegir IMPERMEABILIZACIÓN
   → Dropdown: "Recubrimiento interior"
   → Opciones: Liner / Gresite / Porcelánico / Pintura / Microcemento
   → Subcategorías se expanden
   → Calcula automáticamente precio
   
5. Elegir opcionales (sistemas limpieza, etc.)
```

---

## ⚠️ ERRORES COMUNES A EVITAR

### ❌ ERROR 1: Confundir Gunita con Impermeabilización
```
INCORRECTO:
- El cliente pregunta "¿Qué tipo de piscina quieres?"
- Pregunta "¿Liner o Gresite?"
- Es AMBIGUO - ¿Pregunta por estructura O por impermeabilización?

CORRECTO:
- Primero: "¿Qué tipo de estructura?" (Gunita, prefabricado, etc.)
- Luego: "¿Qué impermeabilización?" (Liner, Gresite, etc.)
```

### ❌ ERROR 2: Obligar a elegir ambas
```
INCORRECTO:
- Cliente DEBE elegir Gunita obligatoriamente
- Luego DEBE elegir Impermeabilización
- Pero algunos clientes quieren SOLO reparar (sin estructura nueva)

CORRECTO:
- Estructura: Opcional (si quieren nueva piscina)
- Impermeabilización: Obligatoria (si hay vaso)
- O reparación: Solo impermeabilización (sin estructura)
```

### ❌ ERROR 3: Calcular mal la superficie
```
INCORRECTO:
- Superficie = largo × ancho (SOLO SUELO)
- Se olvida de paredes
- Resultado: 50 m² en lugar de 104 m²

CORRECTO:
- Superficie = (2×largo×prof) + (2×ancho×prof) + (largo×ancho)
```

### ❌ ERROR 4: Mezclar precios
```
INCORRECTO:
- Gunita: 85€/m³
- Impermeabilización: 45€/m²
- Sumarlos sin pensar: 85 + 45 = 130 ❌

CORRECTO:
- Gunita: 90 m³ × 85€/m³ = 7,650€
- Impermeabilización: 104 m² × 45€/m² = 4,680€
- TOTAL: 7,650 + 4,680 = 12,330€ ✅
```

---

## 📌 CHECKLIST PARA FASE 3

Cuando Gemini audite, VERIFICA:

### Sobre GUNITA:
- [ ] ¿Está en categoría "construccion"?
- [ ] ¿Se calcula por VOLUMEN (m³)?
- [ ] ¿Precio base es ~85€/m³?
- [ ] ¿Es OPCIONAL (puedes no elegir)?
- [ ] ¿Se puede combinar con CUALQUIER impermeabilización?

### Sobre IMPERMEABILIZACIÓN:
- [ ] ¿Está en categoría "recubrimientos"?
- [ ] ¿Las 5 opciones están listadas? (Liner, Pintura, Epoxi, Cerámico, Porcelánico)
- [ ] ¿Se calcula por SUPERFICIE MOJADA (m²)?
- [ ] ¿Fórmula de superficie incluye paredes + suelo?
- [ ] ¿Es OBLIGATORIA (no puedes no elegir)?
- [ ] ¿Hay subcategorías para cada tipo?

### Sobre COMBINAR:
- [ ] ¿Cliente puede elegir Gunita + Gresite?
- [ ] ¿Presupuesto suma ambos precios correctamente?
- [ ] ¿Se valida que combinación es válida?

---

## 🎓 RESUMEN EN 30 SEGUNDOS

**GUNITA = Vaso (estructura, no se ve)**
- Categoría: construccion
- Cálculo: Volumen × 85€/m³
- Ejemplo: 90 m³ × 85€ = 7,650€

**IMPERMEABILIZACIÓN = Revestimiento (se ve, sella el agua)**
- Categoría: recubrimientos
- Cálculo: Superficie mojada × precio/m²
- Ejemplo: 104 m² × 45€ = 4,680€

**COMBINACIÓN:**
Gunita (7,650€) + Impermeabilización (4,680€) = 12,330€ ✅

---

**GUARDAR ESTE DOCUMENTO.** Lo necesitarás para validar Fase 3.
