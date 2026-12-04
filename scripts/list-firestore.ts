import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = path.resolve(__dirname, '../serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  throw new Error(`No se encontró serviceAccountKey.json en ${serviceAccountPath}`);
}

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'))),
});

const db = getFirestore();

async function main() {
  const collections = await db.listCollections();

  const dump: Record<string, any[]> = {};

  for (const col of collections) {
    const snap = await col.get();
    dump[col.id] = [];
    snap.forEach(doc => {
      dump[col.id].push({
        id: doc.id,
        ...doc.data(),
      });
    });
  }

  const outputPath = path.resolve(process.cwd(), 'firestore_dump.json');
  fs.writeFileSync(outputPath, JSON.stringify(dump, null, 2), 'utf8');
  console.log(`✅ Dump Firestore generado en: ${outputPath}`);
}

main().catch(err => {
  console.error('❌ Error al listar Firestore:', err);
  process.exit(1);
});
