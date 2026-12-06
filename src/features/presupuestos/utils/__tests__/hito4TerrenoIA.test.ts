import { Presupuesto } from '../../types/presupuestos';
import {
  buildPoolVisualizationPrompt,
  clampComposerTransform,
  computeCompositeDrawParams,
  mapSoilToTipoTerreno,
  parseTerrainAnalysisResponse,
} from '../aiVisualization';
import { presupuestoToQuotePayload } from '../presupuestoAdapter';
import { calcularDesglosePresupuesto } from '../presupuestoCalculator';

describe('Hito 4: Constructor de prompt fotorrealista', () => {
  const samplePresupuesto: Partial<Presupuesto> = {
    modo: 'piscina_completa',
    calidad: 'Estándar',
    piscina: {
      tipo: 'personalizada',
      forma: 'romana',
      dimensiones: {
        largo: 8,
        ancho: 4,
        profundidadMin: 1.1,
        profundidadMax: 2.0,
        profundidadMedia: 1.55,
      },
      metrosCuadrados: 69.2,
      metrosLineales: 24,
      volumen: 49.6,
    },
    recubrimiento: {
      id: 'rec-porc',
      nombre: 'Porcelánico Estándar 20x20cm',
      tipo: 'porcelanico',
      precio: 60,
    },
    coronacion: {
      id: 'cor-comp',
      nombre: 'Composite Exterior',
      tipo: 'composite',
      precio: 75,
    },
    escalera: {
      tipo: 'interior_recta',
      nombre: 'Escalera Interior Recta',
      peldaños: 6,
      ancho: 2,
      precio: 1441.71,
    },
    playas: [{ id: 'p1', tipo: 'solarium', nombre: 'Solárium Teca', superficie: 15, precioM2: 90, costeTotal: 1350 }],
    jacuzzis: [{ id: 'j1', tipo: 'burbuja', nombre: 'Banco Burbujas 4 plazas', precio: 2200 }],
    cubierta: { id: 'c1', tipo: 'automatica', nombre: 'Persiana Solar Automática' },
  };

  test('incluye forma, dimensiones, pendiente, materiales reales y guía de encaje 3D', () => {
    const prompt = buildPoolVisualizationPrompt(samplePresupuesto, {
      hasTerrainPhoto: true,
      hasCompositeGuide: true,
      lightingStyle: 'Atardecer cálido',
      extraNotes: 'Respetar valla de madera lateral',
    });

    expect(prompt).toContain('Forma romana');
    expect(prompt).toContain('8m x 4m');
    expect(prompt).toContain('1.10m a 2.00m');
    expect(prompt).toContain('Porcelánico Estándar 20x20cm');
    expect(prompt).toContain('Composite Exterior');
    expect(prompt).toContain('Escalera Interior Recta');
    expect(prompt).toContain('Solárium Teca');
    expect(prompt).toContain('Banco Burbujas 4 plazas');
    expect(prompt).toContain('Persiana Solar Automática');
    expect(prompt).toContain('INSTRUCCIÓN ESTRICTA DE ENCAJE');
    expect(prompt).toContain('Atardecer cálido');
    expect(prompt).toContain('Respetar valla de madera lateral');
  });

  test('prioriza acabado integral de impermeabilización cuando esAcabadoIntegral es true', () => {
    const prompt = buildPoolVisualizationPrompt({
      ...samplePresupuesto,
      impermeabilizacion: {
        id: 'imp-liner',
        origen: 'impermeabilizaciones_tipos',
        nombre: 'Liner Armado Alkorplan 1.5mm',
        tipo: 'liner',
        precioM2: 65,
        esAcabadoIntegral: true,
        mallaIncluida: true,
      },
    });

    expect(prompt).toContain('Liner Armado Alkorplan 1.5mm');
  });
});

describe('Hito 4: Parseo y normalización de análisis de terreno y compositor', () => {
  test('mapea correctamente tipos de suelo a ObraCivil', () => {
    expect(mapSoilToTipoTerreno('Roca caliza')).toBe('rocoso');
    expect(mapSoilToTipoTerreno('Arcilla expansiva')).toBe('arcilloso');
    expect(mapSoilToTipoTerreno('Arena / Tierra vegetal')).toBe('normal');
  });

  test('parsea respuesta JSON con bloques markdown y filtra costes inválidos', () => {
    const rawMarkdown = `\`\`\`json
    {
      "soilType": "Arcilla",
      "slope": 11.4,
      "drainage": "Regular",
      "barriers": ["Muro trasero", "Acceso estrecho 2.2m"],
      "areaUtil": 72,
      "recomendacionIA": "Requiere retroexcavadora compacta y evacuación controlada.",
      "advertencias": ["Posible necesidad de muro de contención"],
      "costEstimates": [
        { "concepto": "Miniexcavadora acceso estrecho", "valor": 550 },
        { "concepto": "Inválido", "valor": -100 }
      ]
    }
    \`\`\``;

    const parsed = parseTerrainAnalysisResponse(rawMarkdown, 'presu-123', 'gemini-2.5-flash');

    expect(parsed.presupuestoId).toBe('presu-123');
    expect(parsed.modeloUsado).toBe('gemini-2.5-flash');
    expect(parsed.tipoSueloEstimado).toBe('Arcilla');
    expect(parsed.tipoTerrenoSugerido).toBe('arcilloso');
    expect(parsed.pendienteGrados).toBe(11.4);
    expect(parsed.desnivelDetectado).toBe(true);
    expect(parsed.accesoMaquinaria).toBe('regular');
    expect(parsed.areaUtilEstimada).toBe(72);
    expect(parsed.barrerasDetectadas).toEqual(['Muro trasero', 'Acceso estrecho 2.2m']);
    expect(parsed.costesExtraSugeridos).toEqual([
      { concepto: 'Miniexcavadora acceso estrecho', importe: 550 },
    ]);
    expect(parsed.aplicadoAlPresupuesto).toBe(false);
  });

  test('normaliza transformaciones del compositor protegiendo contra NaN y límites', () => {
    const clamped = clampComposerTransform({
      x: Number.NaN,
      y: 350,
      scaleX: 5,
      scaleY: 0.02,
      rotationDeg: -360,
      opacity: 0.1,
    });

    expect(Number.isFinite(clamped.x)).toBe(true);
    expect(clamped.scaleX).toBe(2.5);
    expect(clamped.scaleY).toBe(0.1);
    expect(clamped.rotationDeg).toBe(-180);
    expect(clamped.opacity).toBe(0.25);

    const draw = computeCompositeDrawParams(760, 440, 400, 250, {
      x: 380,
      y: 260,
      scaleX: 0.6,
      scaleY: 0.6,
      rotationDeg: 15,
      opacity: 0.9,
    });

    expect(draw.width).toBe(240);
    expect(draw.height).toBe(150);
    expect(draw.rotationDeg).toBe(15);
  });

  test('presupuestoToQuotePayload adjunta imagenProyectoUrl por prioridad sin alterar importes', () => {
    const presu: Partial<Presupuesto> = {
      modo: 'piscina_completa',
      calidad: 'Estándar',
      piscina: {
        tipo: 'personalizada',
        forma: 'rectangular',
        dimensiones: { largo: 8, ancho: 4, profundidadMin: 1.2, profundidadMax: 1.6, profundidadMedia: 1.4 },
        metrosCuadrados: 65.6,
        metrosLineales: 24,
        volumen: 44.8,
      },
      playas: [],
      jacuzzis: [],
      items: [],
      fotoTerrenoUrl: 'https://example.com/foto.jpg',
      composicion3dUrl: 'https://example.com/comp.jpg',
      renderIaUrl: 'https://example.com/render.jpg',
    };

    const desglose = calcularDesglosePresupuesto(presu, {});
    const payload = presupuestoToQuotePayload(presu, desglose);

    expect(payload.imagenProyectoUrl).toBe('https://example.com/render.jpg');
    expect(payload.imagenProyectoEtiqueta).toBe('Render Fotorrealista IA');
    expect(payload.costes.total).toBe(desglose.total);
  });
});
