import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

const serviceAccountPath = join(process.cwd(), 'serviceAccountkey.json');
let serviceAccount;

try {
  serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
} catch (error) {
  console.error('Error leyendo serviceAccountkey.json:', error.message);
  process.exit(1);
}

initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

async function checkDuplicates() {
  console.log('🔍 Buscando duplicados en equipamiento_basico...');
  const snapshot = await db.collection('equipamiento_basico').get();

  const nombres = {};
  const duplicados = [];

  snapshot.forEach(doc => {
    const data = doc.data();
    const nombre = data.nombre;
    if (nombres[nombre]) {
      duplicados.push({
        docId_1: nombres[nombre],
        docId_2: doc.id,
        nombre: nombre,
        precio: data.precios?.precio_base || data.precio_base,
      });
    }
    nombres[nombre] = doc.id;
  });

  if (duplicados.length > 0) {
    console.log('❌ DUPLICADOS ENCONTRADOS:');
    console.table(duplicados);
  } else {
    console.log('✅ Sin duplicados en equipamiento_basico');
  }
}

checkDuplicates()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
