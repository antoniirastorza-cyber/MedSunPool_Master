import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

// Cargar serviceAccountKey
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

async function verifyMigration() {
  console.log('Verificando migración (Admin SDK)...');

  // 1. Contar documentos originales
  const oldRef = db.collection('componentes_filtracion');
  const oldSnap = await oldRef.get();
  console.log(`Colección 'componentes_filtracion': ${oldSnap.size} documentos.`);

  // 2. Contar documentos en nuevas colecciones
  const cols = [
    'equipamiento_basico',
    'robots_limpiadores',
    'limpieza_componentes_auxiliares',
    'iluminacion_componentes_auxiliares',
  ];

  let totalMigrated = 0;
  for (const colName of cols) {
    const snap = await db.collection(colName).get();
    console.log(`Colección '${colName}': ${snap.size} documentos.`);
    totalMigrated += snap.size;
  }

  if (totalMigrated === 0 && oldSnap.size > 0) {
    console.warn('ALERTA: No parece haber datos en las nuevas colecciones.');
  } else {
    console.log('Parece que los datos existen en las nuevas colecciones.');
  }

  // 3. Verificar grupos de filtración
  console.log('\nVerificando grupos de filtracion...');
  const groupsRef = db.collection('grupos_filtracion');
  const groupsSnap = await groupsRef.get();

  let convertedGroups = 0;
  let totalGroups = 0;

  groupsSnap.forEach(doc => {
    totalGroups++;
    const data = doc.data();
    const components = data.componentes_vinculados || data.componentes || [];
    const isConverted = components.some(c => c.coleccion && c.componente_id);
    if (isConverted) convertedGroups++;
  });

  console.log(`Grupos de filtración: ${totalGroups} total.`);
  console.log(`Grupos con formato actualizado (detectado): ${convertedGroups}`);

  if (convertedGroups < totalGroups && totalGroups > 0) {
    console.warn(
      `ATENCIÓN: Solo ${convertedGroups} de ${totalGroups} grupos parecen actualizados.`
    );
  } else {
    console.log('Todos los grupos parecen tener el formato actualizado.');
  }
}

verifyMigration()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
