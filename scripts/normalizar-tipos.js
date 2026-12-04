const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountkey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function normalizarTipos() {
  const colRef = db.collection('equipamiento_basico');
  const snapshot = await colRef.get();

  let actualizados = 0;
  const tiposEncontrados = new Set();

  console.log(`Buscando documentos en equipamiento_basico...`);

  for (const doc of snapshot.docs) {
    const data = doc.data();
    if (data.tipo) {
      tiposEncontrados.add(data.tipo);
      const tipoNormalizado = data.tipo.toLowerCase();

      if (data.tipo !== tipoNormalizado) {
        await doc.ref.update({ tipo: tipoNormalizado });
        console.log(`✅ ${doc.id}: "${data.tipo}" → "${tipoNormalizado}"`);
        actualizados++;
      }
    }
  }

  console.log(`\n📊 Tipos encontrados:`, Array.from(tiposEncontrados));
  console.log(`\n✅ Total documentos actualizados: ${actualizados}`);
  process.exit(0);
}

normalizarTipos().catch(err => {
  console.error(err);
  process.exit(1);
});
