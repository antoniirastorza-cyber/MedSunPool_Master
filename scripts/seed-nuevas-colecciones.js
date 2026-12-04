const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountkey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const tratamiento = [
  {
    id: 'electrolisis_salina_50gh',
    nombre: 'Electrolisis Salina 50g/h',
    tipo: 'electrolisis',
    descripcion: 'Generador de cloro por electrolisis salina',
    precio: 1950,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 20,
      volumen_piscina_maximo: 50,
      produccion_cloro_gh: 50,
      consumo_sal_kg_mes: 2.5,
    },
  },
  {
    id: 'electrolisis_salina_100gh',
    nombre: 'Electrolisis Salina 100g/h',
    tipo: 'electrolisis',
    descripcion: 'Generador de cloro por electrolisis salina',
    precio: 2850,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 50,
      volumen_piscina_maximo: 120,
      produccion_cloro_gh: 100,
      consumo_sal_kg_mes: 5,
    },
  },
  {
    id: 'regulador_ph_automatico',
    nombre: 'Regulador Automático pH',
    tipo: 'regulador_ph',
    descripcion: 'Sistema automático de regulación de pH',
    precio: 850,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 0,
      volumen_piscina_maximo: null,
      rango_ph_control: '6.8-7.6',
      tipo_controlador: 'digital',
    },
  },
  {
    id: 'regulador_nivel_automatico',
    nombre: 'Regulador Automático Nivel',
    tipo: 'regulador_nivel',
    descripcion: 'Mantiene automáticamente el nivel de agua',
    precio: 380,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 0,
      volumen_piscina_maximo: null,
      caudal_maximo_lh: 60,
      tipo_electrodo: 'conductividad',
    },
  },
  {
    id: 'flotador_nivel_mecanico',
    nombre: 'Flotador Nivel Mecánico',
    tipo: 'flotador',
    descripcion: 'Sistema mecánico de control de nivel',
    precio: 120,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 0,
      volumen_piscina_maximo: null,
      tipo_flotador: 'mecanico_simple',
    },
  },
  {
    id: 'testador_cloro_digital',
    nombre: 'Testador Cloro Digital',
    tipo: 'testador',
    descripcion: 'Medidor digital de cloro y pH',
    precio: 280,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 0,
      volumen_piscina_maximo: null,
      precision: '0.1 ppm',
      rango_medicion: '0-3.5 ppm',
    },
  },
  {
    id: 'esterilizador_uv_36w',
    nombre: 'Esterilizador UV 36W',
    tipo: 'uv',
    descripcion: 'Sistema de desinfección por rayos UV',
    precio: 680,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 10,
      volumen_piscina_maximo: 40,
      potencia_w: 36,
      caudal_maximo_lh: 8000,
    },
  },
  {
    id: 'esterilizador_uv_55w',
    nombre: 'Esterilizador UV 55W',
    tipo: 'uv',
    descripcion: 'Sistema de desinfección por rayos UV',
    precio: 950,
    imagen: '',
    activo: true,
    especificaciones: {
      volumen_piscina_minimo: 40,
      volumen_piscina_maximo: 100,
      potencia_w: 55,
      caudal_maximo_lh: 12000,
    },
  },
];

const extra = [
  {
    id: 'manta_termica_4x2',
    nombre: 'Manta Térmica 4x2m',
    tipo: 'manta_termica',
    descripcion: 'Aislamiento térmico para piscinas',
    precio: 95,
    imagen: '',
    activo: true,
    especificaciones: {
      ancho_m: 4,
      largo_m: 2,
      grosor_mm: 400,
      area_cobertura_m2: 8,
    },
  },
  {
    id: 'aislamiento_tuberias_19mm',
    nombre: 'Aislamiento Tuberías 19mm',
    tipo: 'aislamiento',
    descripcion: 'Protección térmica para tuberías',
    precio: 12.5,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_interno_mm: 19,
      espesor_mm: 6,
      longitud_m: 1,
      material: 'espuma_polietileno',
    },
  },
  {
    id: 'aislamiento_tuberias_25mm',
    nombre: 'Aislamiento Tuberías 25mm',
    tipo: 'aislamiento',
    descripcion: 'Protección térmica para tuberías',
    precio: 15,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_interno_mm: 25,
      espesor_mm: 6,
      longitud_m: 1,
      material: 'espuma_polietileno',
    },
  },
  {
    id: 'escalera_piscina_3_peldanos',
    nombre: 'Escalera Piscina 3 Peldaños',
    tipo: 'escalera',
    descripcion: 'Escalera de entrada/salida',
    precio: 185,
    imagen: '',
    activo: true,
    especificaciones: {
      num_peldanos: 3,
      ancho_cm: 45,
      material: 'acero_inoxidable',
      carga_maxima_kg: 150,
    },
  },
];

const accesorios = [
  {
    id: 'desague_fondo_2',
    nombre: 'Desagüe Fondo 2"',
    tipo: 'desague',
    descripcion: 'Desagüe de fondo con tuerca roscada',
    precio: 60,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_pulgadas: 2,
      tipo_conexion: 'rosca_interior',
      material: 'pvc',
    },
  },
  {
    id: 'desague_fondo_25',
    nombre: 'Desagüe Fondo 2.5"',
    tipo: 'desague',
    descripcion: 'Desagüe de fondo con tuerca roscada',
    precio: 75,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_pulgadas: 2.5,
      tipo_conexion: 'rosca_interior',
      material: 'pvc',
    },
  },
  {
    id: 'desague_fondo_3',
    nombre: 'Desagüe Fondo 3"',
    tipo: 'desague',
    descripcion: 'Desagüe de fondo con tuerca roscada',
    precio: 95,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_pulgadas: 3,
      tipo_conexion: 'rosca_interior',
      material: 'pvc',
    },
  },
  {
    id: 'valvula_selectora_3_vias',
    nombre: 'Válvula Selectora 6 Vías 1.5"',
    tipo: 'valvula',
    descripcion: 'Válvula selectora multivía',
    precio: 180,
    imagen: '',
    activo: true,
    especificaciones: {
      num_vias: 6,
      diametro_pulgadas: 1.5,
      tipo_cierre: 'manual_palanca',
    },
  },
  {
    id: 'toma_limpiafondos_universal',
    nombre: 'Toma Limpiafondos 2"',
    tipo: 'toma_limpiafondos',
    descripcion: 'Conexión para limpiafondos',
    precio: 45,
    imagen: '',
    activo: true,
    especificaciones: {
      diametro_pulgadas: 2,
      tipo_rosca: 'interior',
    },
  },
];

async function seed() {
  const collections = [
    { name: 'tratamiento_agua', data: tratamiento },
    { name: 'equipamiento_extra', data: extra },
    { name: 'otros_accesorios', data: accesorios },
  ];

  for (const col of collections) {
    console.log(`Sembrando colección: ${col.name}...`);
    const batch = db.batch();
    const colRef = db.collection(col.name);

    for (const item of col.data) {
      const docRef = colRef.doc(item.id);
      batch.set(docRef, {
        ...item,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
    console.log(`✅ ${col.name} completada (${col.data.length} docs)`);
  }

  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
