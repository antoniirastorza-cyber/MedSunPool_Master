import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function validateCatalog() {
  console.log('\n✅ VALIDANDO INTEGRIDAD DEL CATÁLOGO\n');

  const collections = {
    piscinasEstandar: 0,
    recubrimientos: 0,
    coronaciones: 0,
    gruposFiltración: 0,
    productos: 0
  };

  for (const [collection] of Object.entries(collections)) {
    try {
      const snap = await db.collection(collection).get();
      collections[collection] = snap.size;
      console.log(`✅ ${collection}: ${snap.size} documentos`);
    } catch (error) {
      console.error(`❌ ${collection}: Error - ${error.message}`);
    }
  }

  const productos = await db.collection('productos').get();

  const conflictos = [];

  productos.forEach(doc => {
    const data = doc.data();
    if (data.categoria_nombre === 'estructura' || data.categoria_nombre === 'acabados') {
      conflictos.push(
        `⚠️  ${data.nombre} sigue en productos (debería estar eliminado)`
      );
    }
  });

  if (conflictos.length > 0) {
    console.log('\n⚠️  CONFLICTOS ENCONTRADOS:\n');
    conflictos.forEach(c => console.log(c));
  } else {
    console.log('\n✅ No hay duplicados de "estructura" o "acabados" en productos');
  }

  console.log('\n📊 RESUMEN FINAL:\n');
  console.log(JSON.stringify(collections, null, 2));
  console.log('\n✅ Validación completada\n');

  process.exit(0);
}

validateCatalog().catch(console.error);
