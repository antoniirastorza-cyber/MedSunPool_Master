import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function identifyDuplicates() {
  console.log('\n🔍 IDENTIFICANDO DUPLICADOS EN COLECCIÓN "productos"\n');

  const productosSnap = await db.collection('productos').get();
  const piscinasSnap = await db.collection('piscinasEstandar').get();
  const recubrSnap = await db.collection('recubrimientos').get();

  const piscinas = new Map();
  const recubrimientos = new Map();

  piscinasSnap.forEach(doc => {
    piscinas.set((doc.data().nombre || '').toLowerCase(), doc.id);
  });

  recubrSnap.forEach(doc => {
    recubrimientos.set((doc.data().nombre || '').toLowerCase(), doc.id);
  });

  const duplicadosAEliminar = [];
  const productosAMantener = [];

  productosSnap.forEach(doc => {
    const data = doc.data();
    const nombre = (data.nombre || '').toLowerCase();

    if (data.categoria_nombre === 'estructura' && piscinas.has(nombre)) {
      duplicadosAEliminar.push({
        id: doc.id,
        nombre: data.nombre,
        tipo: 'piscina',
        razon: `Duplicado de piscinasEstandar/${piscinas.get(nombre)}`
      });
    } else if (data.categoria_nombre === 'acabados' && recubrimientos.has(nombre)) {
      duplicadosAEliminar.push({
        id: doc.id,
        nombre: data.nombre,
        tipo: 'recubrimiento',
        razon: `Duplicado de recubrimientos/${recubrimientos.get(nombre)}`
      });
    } else {
      productosAMantener.push({
        id: doc.id,
        nombre: data.nombre,
        categoria: data.categoria_nombre,
        unidad: data.unidad
      });
    }
  });

  const report = {
    timestamp: new Date().toISOString(),
    duplicadosAEliminar: duplicadosAEliminar.length,
    productosAMantener: productosAMantener.length,
    detalles: {
      duplicados: duplicadosAEliminar,
      mantener: productosAMantener
    }
  };

  console.log('📋 REPORTE:\n');
  console.log(`Duplicados encontrados: ${duplicadosAEliminar.length}`);
  console.log(`Productos a mantener: ${productosAMantener.length}`);
  console.log('\n❌ DUPLICADOS A ELIMINAR:\n');
  duplicadosAEliminar.forEach(dup => {
    console.log(`  - ${dup.nombre} (${dup.tipo})
    ID: ${dup.id}
    ${dup.razon}
`);
  });

  console.log('\n✅ PRODUCTOS A MANTENER:\n');
  productosAMantener.forEach(prod => {
    console.log(`  - ${prod.nombre} [${prod.categoria}] (${prod.unidad})`);
  });

  fs.writeFileSync('duplicate-analysis.json', JSON.stringify(report, null, 2));
  console.log('\n✅ Reporte guardado: duplicate-analysis.json\n');

  process.exit(0);
}

identifyDuplicates().catch(console.error);
