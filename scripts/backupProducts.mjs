import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function backupProducts() {
  console.log('\n📦 CREANDO RESPALDO DE "productos"\n');

  const snapshot = await db.collection('productos').get();
  const backup = {};

  snapshot.forEach(doc => {
    backup[doc.id] = doc.data();
  });

  const filename = `backup-productos-${new Date().toISOString().split('T')[0]}.json`;
  fs.writeFileSync(filename, JSON.stringify(backup, null, 2));

  console.log(`✅ Respaldo creado: ${filename}`);
  console.log(`   Total documentos: ${snapshot.size}\n`);

  process.exit(0);
}

backupProducts().catch(console.error);
