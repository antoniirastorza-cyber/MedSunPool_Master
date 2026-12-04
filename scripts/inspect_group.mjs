import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

const serviceAccountPath = join(process.cwd(), 'serviceAccountkey.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

async function inspectGroup() {
  const snap = await db.collection('grupos_filtracion').limit(1).get();
  if (snap.empty) {
    console.log('No found groups');
    return;
  }
  const doc = snap.docs[0];
  console.log('ID:', doc.id);
  console.log('Data:', JSON.stringify(doc.data(), null, 2));
}

inspectGroup();
