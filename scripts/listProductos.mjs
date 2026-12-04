import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: 'https://medsunpool-app.firebaseio.com'
});

const db = admin.firestore();

async function listProductos() {
  try {
    const snapshot = await db.collection('productos').get();
    const byCategory = {};
    
    snapshot.forEach(doc => {
      const categoria = doc.data().categoria_nombre || 'sin_categoria';
      if (!byCategory[categoria]) byCategory[categoria] = [];
      byCategory[categoria].push({
        id: doc.id,
        nombre: doc.data().nombre,
        unidad: doc.data().unidad,
        precio: doc.data().precio,
        visible: doc.data().visible,
        campos: Object.keys(doc.data())
      });
    });
    
    console.log('\n=== PRODUCTOS POR CATEGORÍA ===\n');
    console.log(JSON.stringify(byCategory, null, 2));
    
    // También guarda en un archivo
    fs.writeFileSync('productos-list.json', JSON.stringify(byCategory, null, 2));
    console.log('\n✅ Guardado en: productos-list.json\n');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

listProductos();
