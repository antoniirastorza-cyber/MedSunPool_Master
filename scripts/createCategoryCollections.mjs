import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Mapa: categoria_id -> nombre de colección en Firestore
// Ajusta los nombres si en tu proyecto alguno es distinto.
const CATEGORY_COLLECTIONS = {
  piscinas_estandar: 'piscinas_estandar',      // ya existe
  recubrimientos: 'recubrimientos',            // ya existe
  coronaciones: 'coronaciones',                // ya existe
  sistemas_filtracion: 'grupos_filtracion',    // o 'componentes_filtracion'

  equipamiento_basico: 'equipamiento_basico',
  equipamiento_extra: 'equipamiento_extra',
  escaleras: 'escaleras',
  sistemas_limpieza: 'sistemas_limpieza',
  iluminacion: 'iluminacion',
  climatizacion: 'climatizacion',
  cubiertas: 'cubiertas',
  accesorios: 'accesorios',
  otros: 'otros'
};

async function main() {
  console.log('\nCREANDO COLECCIONES POR CATEGORÍA CON DOCUMENTO "_plantilla"\n');

  const catsSnap = await db.collection('categorias_productos').get();

  if (catsSnap.empty) {
    console.log('ERROR: categorias_productos está vacía. Crea primero las categorías y vuelve a ejecutar.\n');
    process.exit(1);
  }

  const categorias = catsSnap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  for (const cat of categorias) {
    const categoriaId = cat.id;

    const collectionName = CATEGORY_COLLECTIONS[categoriaId];
    if (!collectionName) {
      console.log(`AVISO: Sin mapeo para categoria_id="${categoriaId}", se omite.`);
      continue;
    }

    const colRef = db.collection(collectionName);
    const plantillaRef = colRef.doc('_plantilla');

    const snap = await plantillaRef.get();
    if (snap.exists) {
      console.log(`INFO: Ya existe colección "${collectionName}" con "_plantilla" → se deja tal cual.`);
      continue;
    }

    const now = new Date();

    await plantillaRef.set({
      categoria_id: categoriaId,
      categoria_nombre: cat.nombre || categoriaId,
      activo: false,
      esPlantilla: true,
      nombre: 'Plantilla ejemplo',
      descripcion: `Documento de ejemplo para la colección ${collectionName}`,
      precio: 0,
      unidad: 'ud',
      createdAt: now,
      updatedAt: now
    });

    console.log(`OK: Creada colección "${collectionName}" con documento "_plantilla" (categoria_id=${categoriaId})`);
  }

  console.log('\nFIN: Todas las colecciones por categoría tienen al menos un documento "_plantilla".\n');
  process.exit(0);
}

main().catch(err => {
  console.error('ERROR creando colecciones por categoría:', err);
  process.exit(1);
});
