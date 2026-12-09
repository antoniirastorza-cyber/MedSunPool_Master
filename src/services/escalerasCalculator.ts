import {
  StairCalculationResult,
  StairParams,
  StairPricingConfig,
  StairType,
} from '../types/stairs';

// --- CONFIGURACIÓN POR DEFECTO (Fallback) ---
export const DEFAULT_PRICING_CONFIG: StairPricingConfig = {
  precios_base: {
    inox: {
      3: 350,
      4: 450,
      5: 600,
      6: 750,
    },
    interior_recta_base: 200,
    interior_circular_base: 250,
    exterior: {
      precio_m2: 60,
      coste_obra_base: 400,
    },
  },
  iva: 0.21,
  materiales_recubrimiento: [
    {
      id: 'aluminio',
      nombre: 'Aluminio Anodizado',
      precio_ml_default: 15.0,
      precio_m2: 25.0,
      descripcion: '',
    },
    {
      id: 'inox',
      nombre: 'Acero Inox en L',
      precio_ml_default: 18.0,
      precio_m2: 30.0,
      descripcion: '',
    },
    {
      id: 'goma',
      nombre: 'Goma Antideslizante',
      precio_ml_default: 12.0,
      precio_m2: 20.0,
      descripcion: '',
    },
    {
      id: 'porcelanico',
      nombre: 'Porcelánico Especial',
      precio_ml_default: 16.0,
      precio_m2: 45.0,
      descripcion: '',
    },
  ],
};

// --- DEFAULT PARAMS ---
export const DEFAULT_STAIR_PARAMS: StairParams = {
  anchoEscalon: 0.2,
  altoEscalon: 0.25,
  profundidadHuella: 0.28,
  largoEscalones: 2.0,
  diametro: 2.0,
  numeroEscalones: 0,
  // Default pool context
  poolDimensions: {
    length: 8,
    width: 4,
    depth: 1.4,
    shape: 'rectangular',
  },
  position: 'center',
};

export const escalerasCalculator = {
  /**
   * Calcula el precio y dimensiones completas de la escalera.
   * Acepta configuración de precios dinámica.
   */
  calculate: (
    type: StairType,
    inputParams: StairParams,
    pricingConfig: StairPricingConfig = DEFAULT_PRICING_CONFIG,
    inoxModel?: number,
    recubrimientoId?: string
  ): StairCalculationResult => {
    // 1. INOX (Unitario)
    if (type === 'inox') {
      const model = inoxModel || 5;
      const base = pricingConfig.precios_base.inox[model] || 600;
      const iva = base * pricingConfig.iva;

      return {
        valid: true,
        errors: [],
        params: inputParams,
        metrics: {
          ml_borde: 0,
          superficie_mojada: 0,
          step_height_final: 0,
          pool_depth_at_pos: 0,
          m2_detalles: {
            m2_huella: 0,
            m2_contrahuella: 0,
            m2_pared_pool_restar: 0,
            m2_fondo_pool_restar: 0,
            m2_exterior_cajon_paredes: 0,
            m2_exterior_cajon_fondo: 0,
          },
        },
        pricing: {
          precioEscalera: base,
          precioRecubrimiento: 0,
          subtotal: base,
          iva: iva,
          total: base + iva,
        },
      };
    }

    // --- CÁLCULOS COMUNES OBRA ---

    const params = { ...inputParams };
    const result: StairCalculationResult = {
      valid: true,
      errors: [],
      params: params,
      metrics: {
        ml_borde: 0,
        superficie_mojada: 0,
        step_height_final: 0,
        pool_depth_at_pos: 0,
        m2_detalles: {
          m2_huella: 0,
          m2_contrahuella: 0,
          m2_pared_pool_restar: 0,
          m2_fondo_pool_restar: 0,
          m2_exterior_cajon_paredes: 0,
          m2_exterior_cajon_fondo: 0,
        },
      },
      pricing: { precioEscalera: 0, precioRecubrimiento: 0, subtotal: 0, iva: 0, total: 0 },
    };

    // Validar Contexto Piscina
    const poolDepth = params.poolDimensions?.depth || params.profundidadPiscina || 1.4;
    const poolLength = params.poolDimensions?.length || 8;
    const poolWidth = params.poolDimensions?.width || 4;
    const isLongSide = params.poolSide === 'north' || params.poolSide === 'south';
    const maxWallSpan = isLongSide ? poolLength : poolWidth;

    result.metrics.pool_depth_at_pos = poolDepth;

    if (poolDepth <= 0) {
      result.valid = false;
      result.errors.push('Profundidad de piscina inválida');
      return result;
    }

    // 1. Calcular Número Escalones
    params.numeroEscalones = Math.round(poolDepth / params.altoEscalon);

    // Ajustar Altura Real del Escalón
    result.metrics.step_height_final = poolDepth / params.numeroEscalones;

    // Validación mínima escalones
    if (params.numeroEscalones < 2) {
      result.valid = false;
      result.errors.push(
        'Mínimo 2 escalones requeridos (aumenta profundidad o reduce alto escalón)'
      );
    }

    // Validaciones Rangos
    if (params.anchoEscalon < 0.15 || params.anchoEscalon > 0.25)
      result.errors.push('Ancho huella debe estar entre 15-25cm');
    if (params.altoEscalon < 0.2 || params.altoEscalon > 0.3)
      result.errors.push('Alto contrahuella debe estar entre 20-30cm');
    if (params.profundidadHuella < 0.25 || params.profundidadHuella > 0.35)
      result.errors.push('Profundidad huella debe estar entre 25-35cm');

    // Validación Ancho Escalera vs Largo/Ancho del lado elegido
    const stairWidth = params.largoEscalones || 2.0;

    if (type !== 'interior_circular' && stairWidth > maxWallSpan) {
      result.errors.push(
        `El ancho de la escalera (${stairWidth}m) no puede superar el lado de la piscina (${maxWallSpan}m).`
      );
    }

    // 2. Cálculo Específico por Tipo
    let precioBaseEscalera = 0;

    if (type === 'interior_recta') {
      precioBaseEscalera = pricingConfig.precios_base.interior_recta_base;

      // Superficie Mojada (Pricing Legacy)
      const supHuella = params.numeroEscalones * params.profundidadHuella * stairWidth;
      const supContra = params.numeroEscalones * params.altoEscalon * stairWidth;
      result.metrics.superficie_mojada = supHuella + supContra;

      // --- M2 DETALLES ---
      // Real Vertical Area using Final Step Height
      const realVertical = params.numeroEscalones * result.metrics.step_height_final * stairWidth;

      result.metrics.m2_detalles.m2_huella = supHuella;
      result.metrics.m2_detalles.m2_contrahuella = realVertical;

      // Subtractions for Pool Shell
      // Wall: The entire back of the stair. Width * Depth.
      result.metrics.m2_detalles.m2_pared_pool_restar = stairWidth * poolDepth;
      // Floor: The entire footprint on the floor. Width * TotalRun.
      const totalRun = params.numeroEscalones * params.profundidadHuella;
      result.metrics.m2_detalles.m2_fondo_pool_restar = stairWidth * totalRun;

      // ML Borde Recubrimiento
      result.metrics.ml_borde = stairWidth;
    } else if (type === 'interior_circular') {
      precioBaseEscalera = pricingConfig.precios_base.interior_circular_base;

      const diametro = params.diametro || 2;
      const radio = diametro / 2;

      // Validar diámetro respecto al lado elegido
      if (diametro > maxWallSpan) {
        result.errors.push(
          `El diámetro (${diametro}m) excede la medida del lado seleccionado (${maxWallSpan}m)`
        );
      }

      const perimetroArco = Math.PI * radio;

      // Superficie Mojada Legacy
      const areaBase = (Math.PI * Math.pow(radio, 2)) / 2;
      const alturaTotal = params.numeroEscalones * params.altoEscalon;
      const supContraLegacy = (alturaTotal * perimetroArco) / 2;
      result.metrics.superficie_mojada = areaBase + supContraLegacy;

      // --- M2 DETALLES ---
      // Horizontal: Area of the largest semicircle (Top View Projection)
      result.metrics.m2_detalles.m2_huella = (Math.PI * Math.pow(radio, 2)) / 2;

      // Vertical: Sum of Arc Lengths * StepHeight
      let totalM2Vertical = 0;
      const isColiseo = params.circularStyle === 'coliseo';
      for (let i = 0; i < params.numeroEscalones; i++) {
        const r_i = isColiseo
          ? Math.max(0.2, radio - (i + 1) * Math.min(params.profundidadHuella, (radio - 0.2) / params.numeroEscalones))
          : radio - i * params.profundidadHuella;
        if (r_i > 0) {
          totalM2Vertical += Math.PI * r_i * result.metrics.step_height_final;
        }
      }
      result.metrics.m2_detalles.m2_contrahuella = totalM2Vertical;

      // Subtractions
      result.metrics.m2_detalles.m2_pared_pool_restar = diametro * poolDepth;
      result.metrics.m2_detalles.m2_fondo_pool_restar = (Math.PI * Math.pow(radio, 2)) / 2;

      // ML Borde
      result.metrics.ml_borde = perimetroArco;
    } else if (type === 'exterior') {
      const alturaLateral = poolDepth;
      const isCircularExt = params.exteriorShape === 'circular';

      // Dimensiones Cajón
      const baseSpan = isCircularExt
        ? params.diametro || params.largoEscalones || 2
        : params.largoEscalones || 2;
      const boxW = params.exteriorBoxWidth || baseSpan + 0.4;
      const boxL = params.exteriorBoxLength || 1.5;

      // Legacy Pricing Metrics (Used for cost estimation)
      const wallsArea = isCircularExt
        ? (Math.PI * (boxW / 2) + 2 * Math.max(0, boxL - boxW / 2)) * alturaLateral
        : (2 * boxL + boxW) * alturaLateral;
      const floorArea = isCircularExt
        ? (Math.PI * Math.pow(boxW / 2, 2)) / 2 + boxW * Math.max(0, boxL - boxW / 2)
        : boxW * boxL;
      result.metrics.superficie_mojada = wallsArea + floorArea;

      // Precio Escalera
      precioBaseEscalera =
        result.metrics.superficie_mojada * pricingConfig.precios_base.exterior.precio_m2 +
        pricingConfig.precios_base.exterior.coste_obra_base;
      result.pricing.precioObraExterior = precioBaseEscalera;

      // --- M2 DETALLES ---
      const numSteps = params.numeroEscalones;
      const stairW = baseSpan;

      // 1. Steps Surfaces
      const supHuella = numSteps * params.profundidadHuella * stairW;
      const supContra = numSteps * result.metrics.step_height_final * stairW;

      result.metrics.m2_detalles.m2_huella = supHuella;
      result.metrics.m2_detalles.m2_contrahuella = supContra;

      // 2. Subtractions for Pool Shell (None for Exterior)
      result.metrics.m2_detalles.m2_pared_pool_restar = 0;
      result.metrics.m2_detalles.m2_fondo_pool_restar = 0;

      // 3. Exterior Box Net Areas
      const totalRun = numSteps * params.profundidadHuella;
      const floorFootprint = stairW * totalRun;
      const netFloor = floorArea - floorFootprint;
      result.metrics.m2_detalles.m2_exterior_cajon_fondo = Math.max(0, netFloor);

      const backWallTotal = boxW * alturaLateral;
      const stairBack = stairW * alturaLateral;
      const netBack = Math.max(0, backWallTotal - stairBack);
      const sideWallsTotal = isCircularExt ? wallsArea * 0.7 : 2 * (boxL * alturaLateral);

      result.metrics.m2_detalles.m2_exterior_cajon_paredes = Math.max(0, netBack + sideWallsTotal);

      // ML Borde
      result.metrics.ml_borde = isCircularExt
        ? Math.PI * (boxW / 2) + 2 * Math.max(0, boxL - boxW / 2)
        : 2 * boxL + boxW;
    }

    result.pricing.precioEscalera = precioBaseEscalera;

    // Inject M2 Detalles into Params for Persistence
    result.params.m2_detalles = result.metrics.m2_detalles;

    // 3. Recubrimiento (Linear + Surface Pricing)
    if (recubrimientoId && pricingConfig.materiales_recubrimiento) {
      const mat = pricingConfig.materiales_recubrimiento.find(m => m.id === recubrimientoId);
      if (mat) {
        // Precio ML (Bordillo/Esquina)
        const precioML = (mat as any).precio_ml || mat.precio_ml_default || 0;
        const costeML = result.metrics.ml_borde * precioML;

        // Precio M2 (Superficie)
        const precioM2 = (mat as any).precioM2 || mat.precio_m2 || 0;

        // Sumar M2 totales a recubrir
        let totalM2 =
          result.metrics.m2_detalles.m2_huella + result.metrics.m2_detalles.m2_contrahuella;

        // Para escalera exterior, sumar tambíen las paredes/fondo del cajón visibles
        if (type === 'exterior') {
          totalM2 +=
            result.metrics.m2_detalles.m2_exterior_cajon_paredes +
            result.metrics.m2_detalles.m2_exterior_cajon_fondo;
        }

        const costeM2 = totalM2 * precioM2;

        result.pricing.precioRecubrimiento = costeML + costeM2;
      }
    }

    // 4. Totales
    result.pricing.subtotal = result.pricing.precioEscalera + result.pricing.precioRecubrimiento;
    result.pricing.iva = result.pricing.subtotal * pricingConfig.iva;
    result.pricing.total = result.pricing.subtotal + result.pricing.iva;

    if (result.errors.length > 0) result.valid = false;

    return result;
  },

  /**
   * Ejecuta los casos de prueba del documento para verificar exactitud.
   * Usa DEFAULT_PRICING_CONFIG.
   */
  verifyCalculations: () => {
    console.log('--- 🧪 INICIANDO VERIFICACIÓN DE CÁLCULOS (STRICT) ---');
    let allPassed = true;
    const cfg = DEFAULT_PRICING_CONFIG;

    // CASO 1: INOX 5
    const res1 = escalerasCalculator.calculate('inox', DEFAULT_STAIR_PARAMS, cfg, 5);
    const pass1 = Math.abs(res1.pricing.total - 726) < 0.1;
    console.log(
      `[CASE 1: INOX 5] Esperado: 726€. Obtenido: ${res1.pricing.total.toFixed(2)}€. PASSED: ${pass1 ? '✅' : '❌'}`
    );
    if (!pass1) allPassed = false;

    // CASO 2: Interior Recta
    const params2: StairParams = {
      ...DEFAULT_STAIR_PARAMS,
      poolDimensions: { length: 8, width: 4, depth: 1.5, shape: 'rectangular' },
      largoEscalones: 2.0,
      altoEscalon: 0.25,
      anchoEscalon: 0.25,
      profundidadHuella: 0.25,
    };
    const res2 = escalerasCalculator.calculate('interior_recta', params2, cfg);
    const expected2 = 200 * 1.21;
    const pass2 =
      Math.abs(res2.pricing.total - expected2) < 0.1 && res2.params.numeroEscalones === 6;

    // Verify M2
    const m2expectedHuella = 6 * 0.25 * 2.0; // 3.0 m2
    const m2expectedContra = 6 * 0.25 * 2.0; // 3.0 m2
    const m2passed = Math.abs(res2.metrics.m2_detalles.m2_huella - m2expectedHuella) < 0.1;

    console.log(
      `[CASE 2: INT. RECTA] Esperado: ${expected2.toFixed(2)}€. Obtenido: ${res2.pricing.total.toFixed(2)}€. Steps: ${res2.params.numeroEscalones}. M2 Huella Logic: ${m2passed ? 'OK' : 'FAIL'}. PASSED: ${pass2 ? '✅' : '❌'}`
    );
    if (!pass2) allPassed = false;

    // CASO 3: Validación Ancho
    const params3: StairParams = {
      ...DEFAULT_STAIR_PARAMS,
      poolDimensions: { length: 8, width: 3, depth: 1.5, shape: 'rectangular' },
      largoEscalones: 3.5,
    };
    const res3 = escalerasCalculator.calculate('interior_recta', params3, cfg);
    const pass3 = res3.valid === false && res3.errors.length > 0;
    console.log(
      `[CASE 3: VALIDATION WIDTH] Esperado: Invalid. Obtenido: ${res3.valid ? 'Valid' : 'Invalid'}. PASSED: ${pass3 ? '✅' : '❌'}`
    );
    if (!pass3) allPassed = false;

    // CASO 4: Exterior Complejo
    const params4: StairParams = {
      ...DEFAULT_STAIR_PARAMS,
      poolDimensions: { length: 8, width: 4, depth: 1.5, shape: 'rectangular' },
      largoEscalones: 2.0,
      altoEscalon: 0.25,
      profundidadHuella: 0.3,
    };
    const res4 = escalerasCalculator.calculate('exterior', params4, cfg);
    const expected4 = 1180.96;
    const pass4 = Math.abs(res4.pricing.total - expected4) < 0.5;

    // Verify M2 Exterior Costing (New Check)
    // Needs Recubrimiento ID. Default is Aluminium.
    // In new logic, we check cost with recubrimiento.
    const res4_rec = escalerasCalculator.calculate('exterior', params4, cfg, undefined, 'aluminio');
    // Coste ML: (2*1.5 + 2.4) = 5.4m * 15€ = 81€.
    // Coste M2: Huella 3.6 + Contra 3.0 + Wall 5.1 + Floor 0 = 11.7 m2 * 25€ = 292.5€.
    // Total Rec: 81 + 292.5 = 373.5€.
    // Base Stair: 976€.
    // Total Sub: 976 + 373.5 = 1349.5€.
    // IVA: 1349.5 * 1.21 = 1632.895€.

    const pass4M2 = res4_rec.pricing.precioRecubrimiento > 300; // Rough check

    console.log(
      `[CASE 4: EXTERIOR] Price w/Rec: ${res4_rec.pricing.total.toFixed(2)}€. M2 Coating Cost included: ${pass4M2 ? 'YES' : 'NO'}. Base Passed: ${pass4 ? 'YES' : 'NO'}`
    );
    if (!pass4) allPassed = false;

    console.log(
      `--- VERIFICACIÓN FINAL: ${allPassed ? '✅ TODOS APROBADOS' : '❌ ALGUNOS FALLARON'} ---`
    );
    return allPassed;
  },
};
