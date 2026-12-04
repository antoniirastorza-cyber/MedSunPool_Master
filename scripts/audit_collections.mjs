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

async function auditCollections() {
  console.log('📊 Auditando todas las colecciones...');
  const colecciones = [
    'equipamiento_basico',
    'robots_limpiadores',
    'iluminacion_sistemas',
    'iluminacion_componentes_auxiliares',
    'limpieza_componentes_auxiliares',
    'limpieza_sistemas_tradicionales',
    'otros_accesorios',
    'grupos_filtracion',
    'componentes_filtracion', // Verificar que está eliminada
  ];

  await Promise.all(
    colecciones.map(async coll => {
      try {
        const docs = await db.collection(coll).get();
        if (coll === 'componentes_filtracion') {
          if (docs.size === 0) {
            console.log(`✅ ${coll}: ${docs.size} docs (CORRECTO - ELIMINADA/VACÍA)`);
          } else {
            console.log(`❌ ${coll}: ${docs.size} docs (ERROR - DEBERÍA ESTAR VACÍA)`);
          }
        } else {
          console.log(`✅ ${coll}: ${docs.size} docs`);
        }
      } catch (e) {
        console.log(`❌ ${coll}: Error accediendo: ${e.message}`);
      }
    })
  );
}

auditCollections()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
