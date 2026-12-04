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

async function checkReferences() {
  console.log('🔗 Verificando referencias en grupos_filtracion...');
  let referenciasRotas = [];
  let totalVerificadas = 0;

  const snapshot = await db.collection('grupos_filtracion').get();

  for (const doc of snapshot.docs) {
    const grupo = doc.data();
    // Use componentes_vinculados as it's the new standard
    const componentes = grupo.componentes_vinculados || grupo.componentes || [];

    for (const comp of componentes) {
      if (!comp.coleccion || !comp.componente_id) {
        // Skip if legacy structure without needed fields (should not happen if migration worked)
        continue;
      }

      totalVerificadas++;
      try {
        const docRef = db.collection(comp.coleccion).doc(comp.componente_id);
        const existe = await docRef.get();

        if (!existe.exists) {
          referenciasRotas.push({
            grupoId: doc.id,
            grupoNombre: grupo.nombre,
            componente: comp.componente_id,
            coleccion: comp.coleccion,
          });
        }
      } catch (e) {
        referenciasRotas.push({
          grupoId: doc.id,
          grupoNombre: grupo.nombre,
          componente: comp.componente_id,
          coleccion: comp.coleccion,
          error: e.message,
        });
      }
    }
  }

  console.log(`\n📊 Verificadas ${totalVerificadas} referencias`);
  if (referenciasRotas.length > 0) {
    console.log('❌ REFERENCIAS ROTAS:');
    console.table(referenciasRotas);
  } else {
    console.log('✅ Todas las referencias son válidas');
  }
}

checkReferences()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
