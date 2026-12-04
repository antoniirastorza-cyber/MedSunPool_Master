import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust path to point to root where serviceAccount-key.json is
const serviceAccountPath = path.join(__dirname, '..', 'serviceAccountkey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('❌ Service account key not found at:', serviceAccountPath);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// --- DATA SEEDING FOR NEW COLLECTIONS ---

const seedData = {
  limpieza_sistemas_tradicionales: [
    {
      id: 'sistema_basico',
      nombre: 'Sistema de Limpieza Manual',
      precio: 1500,
      descripcion:
        'Kit completo de limpieza manual (Pértiga, cepillo, recogehojas, manguera, limpiafondos manual)',
      activo: true,
      tipo: 'sistema_manual',
    },
  ],
  iluminacion_sistemas: [
    {
      id: 'led_blanco_economica',
      nombre: 'LED Blanco Económico',
      tipo: 'blanco',
      gama: 'economica',
      activo: true,
      caracteristicas: { potencia_w: 12, temperatura_color_k: 6000, control: 'simple_onoff' },
      precios: { precio_por_foco: 80, margen_instalacion: 15, iva: 21 },
      cantidad_focos_recomendada_por_50m2: 2,
    },
    {
      id: 'led_rgb_media',
      nombre: 'LED RGB Gama Media',
      tipo: 'rgb',
      gama: 'media',
      activo: true,
      caracteristicas: { potencia_w: 24, control: 'rgb_basico' },
      precios: { precio_por_foco: 150, margen_instalacion: 15, iva: 21 },
      cantidad_focos_recomendada_por_50m2: 2,
    },
    {
      id: 'led_rgb_premium',
      nombre: 'LED RGB Premium',
      tipo: 'rgb',
      gama: 'premium',
      activo: true,
      caracteristicas: { potencia_w: 35, control: 'rgb_avanzado', wifi: true },
      precios: { precio_por_foco: 280, margen_instalacion: 15, iva: 21 },
      cantidad_focos_recomendada_por_50m2: 2,
    },
  ],
  robots_limpiadores: [
    {
      id: 'aquasphere_asr_105',
      nombre: 'Aquasphere ASR 105',
      gama: 'economica',
      tipo: 'con_cable_hidraulico',
      activo: true,
      especificaciones: { volumen_maximo_m3: 30, limpia: ['fondo', 'paredes'] },
      precios: { precio: 950, iva: 21, margen_instalacion: 20 },
    },
    {
      id: 'zodiac_sweepy_swy3500',
      nombre: 'Zodiac Sweepy SWY 3500',
      gama: 'media',
      tipo: 'con_cable_electrico',
      activo: true,
      especificaciones: { volumen_maximo_m3: 60, limpia: ['fondo', 'paredes', 'linea_flotacion'] },
      precios: { precio: 1200, iva: 21, margen_instalacion: 20 },
    },
    {
      id: 'dolphin_active_x55',
      nombre: 'Dolphin Active X55',
      gama: 'premium',
      tipo: 'con_cable_electrico',
      activo: true,
      especificaciones: {
        volumen_maximo_m3: 100,
        limpia: ['fondo', 'paredes', 'linea_flotacion'],
        app_control: true,
      },
      precios: { precio: 1800, iva: 21, margen_instalacion: 20 },
    },
  ],
  iluminacion_componentes_auxiliares: [
    { id: 'transformador_12v', nombre: 'Transformador 12V', precio: 50, tipo: 'transformador' },
    { id: 'cable_sumergible', nombre: 'Cable Sumergible', precio: 2.5, tipo: 'cable', unidad: 'm' },
    { id: 'caja_conexiones', nombre: 'Caja de Conexiones', precio: 15, tipo: 'caja_conexiones' },
  ],
  limpieza_componentes_auxiliares: [
    { id: 'red_barrido', nombre: 'Red de Barrido', precio: 25, tipo: 'herramienta_manual' },
    { id: 'cepillo_pared', nombre: 'Cepillo de Pared', precio: 30, tipo: 'herramienta_manual' },
    { id: 'pertiga', nombre: 'Pértiga Telescópica', precio: 45, tipo: 'herramienta_manual' },
    {
      id: 'manguera_flotante',
      nombre: 'Manguera Flotante',
      precio: 40,
      tipo: 'herramienta_manual',
    },
  ],
  otros_accesorios: [
    { id: 'desague_2', nombre: 'Desagüe 2"', precio: 10, tipo: 'fontaneria' },
    { id: 'valvula_selector', nombre: 'Válvula Selectora', precio: 80, tipo: 'fontaneria' },
  ],
};

async function migrate() {
  console.log('🚀 Iniciando migración de Firestore...');

  // 1. MIGRAR EQUIPAMIENTO BÁSICO (Bombas, Filtros, etc.) desde componentes_filtracion
  console.log('\n📦 Migrando componentes_filtracion -> equipamiento_basico...');

  try {
    const snapshot = await db.collection('componentes_filtracion').get();

    if (snapshot.empty) {
      console.log('⚠️ La colección componentes_filtracion está vacía o no existe.');
    } else {
      let count = 0;
      for (const docSnapshot of snapshot.docs) {
        const data = docSnapshot.data();
        const id = docSnapshot.id;

        // Mapear campos si es necesario
        // Asumimos que la estructura actual es compatible o la ajustamos minimamente
        const newData = {
          ...data,
          categoria: 'equipamiento_basico', // Forzamos categoría base
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        // Determinar "tipo" normalizado
        let tipo = (data.tipo || data.categoria || 'otro').toLowerCase();
        if (tipo.includes('bomba')) tipo = 'bomba';
        if (tipo.includes('filtro')) tipo = 'filtro';
        if (tipo.includes('skimmer')) tipo = 'skimmer';

        newData.tipo = tipo;

        // Escribir en equipamiento_basico
        await db.collection('equipamiento_basico').doc(id).set(newData);
        process.stdout.write('.');
        count++;
      }
      console.log(`\n✅ Migrados ${count} documentos a equipamiento_basico.`);
    }
  } catch (error) {
    console.error('❌ Error migrando equipamiento_basico:', error);
  }

  // 2. SEEDING DE NUEVAS COLECCIONES
  console.log('\n🌱 Sembrando nuevas colecciones...');

  for (const [collectionName, items] of Object.entries(seedData)) {
    console.log(`   Processing ${collectionName}...`);
    for (const item of items) {
      try {
        const docRef = db.collection(collectionName).doc(item.id);
        const doc = await docRef.get();

        if (!doc.exists) {
          await docRef.set({
            ...item,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          // console.log(`      + Created ${item.id}`);
        } else {
          // console.log(`      = Skipped ${item.id} (exists)`);
        }
      } catch (e) {
        console.error(`Error saving ${item.id} in ${collectionName}:`, e);
      }
    }
    console.log(`   ✅ ${collectionName} check complete.`);
  }

  console.log('\n🏁 Migración completada.');
  process.exit(0);
}

migrate().catch(console.error);
