import admin from 'firebase-admin';
import fs from 'fs';
import readline from 'readline';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(q) {
  return new Promise(resolve => rl.question(q, resolve));
}

// Normaliza el nombre para usarlo como ID
function slugify(nombre) {
  return nombre
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')           // separa acentos
    .replace(/[\u0300-\u036f]/g, '') // quita acentos
    .replace(/[^a-z0-9]+/g, '_')     // todo lo demás -> _
    .replace(/^_+|_+$/g, '');        // quita _ al inicio/fin
}

async function renameCategorias() {
  console.log('\n🔄 RENOMBRAR ID DE CATEGORÍAS A PARTIR DEL CAMPO "nombre"');
  console.log('Colección: categorias_productos\n');

  const snap = await db.collection('categorias_productos').get();

  if (snap.empty) {
    console.log('No hay documentos en categorias_productos.\n');
    process.exit(0);
  }

  const cambios = [];

  snap.forEach(doc => {
    const data = doc.data();
    const nombre = data.nombre;
    if (!nombre || typeof nombre !== 'string') {
      console.log(`⚠️  Documento ${doc.id} sin campo "nombre" válido, se omite.`);
      return;
    }
    const nuevoId = slugify(nombre);
    if (nuevoId === doc.id) {
      console.log(`✅ ${doc.id} ya coincide con el nombre (${nombre}), se deja igual.`);
      return;
    }
    cambios.push({
      oldId: doc.id,
      newId: nuevoId,
      nombre
    });
  });

  if (cambios.length === 0) {
    console.log('\n✅ No hay categorías que renombrar.\n');
    process.exit(0);
  }

  console.log('\n📋 Cambios propuestos (oldId → newId):\n');
  cambios.forEach(c =>
    console.log(`  - ${c.oldId}  →  ${c.newId}   (${c.nombre})`)
  );

  console.log('\nIMPORTANTE:');
  console.log('- Se crearán nuevos documentos con el newId y los mismos datos.');
  console.log('- Luego PUEDES eliminar los oldId manualmente o dejar que el script lo haga.\n');

  const confirm = await question(
    '¿Quieres crear los nuevos documentos con estos IDs? (escribir "SÍ" para continuar): '
  );

  if (confirm !== 'SÍ') {
    console.log('\n❌ Operación cancelada.\n');
    rl.close();
    process.exit(0);
  }

  console.log('\n✍️  Creando nuevos documentos...\n');

  for (const c of cambios) {
    const oldRef = db.collection('categorias_productos').doc(c.oldId);
    const newRef = db.collection('categorias_productos').doc(c.newId);

    const oldSnap = await oldRef.get();
    if (!oldSnap.exists) {
      console.log(`⚠️  ${c.oldId} ya no existe, se omite.`);
      continue;
    }

    const data = oldSnap.data() || {};
    await newRef.set(data, { merge: false });
    console.log(`✅ Creado nuevo doc: ${c.newId} (${c.nombre})`);
  }

  const borrar = await question(
    '\n¿Quieres BORRAR los documentos antiguos (oldId)? (escribir "SÍ" para borrarlos, cualquier otra cosa para dejarlos): '
  );

  if (borrar === 'SÍ') {
    console.log('\n🗑️  Borrando documentos antiguos...\n');
    for (const c of cambios) {
      const oldRef = db.collection('categorias_productos').doc(c.oldId);
      try {
        await oldRef.delete();
        console.log(`✅ Borrado antiguo: ${c.oldId}`);
      } catch (e) {
        console.log(`❌ Error borrando ${c.oldId}: ${e.message}`);
      }
    }
  } else {
    console.log('\nℹ️  Se han dejado los documentos antiguos. Puedes borrarlos manualmente cuando quieras.');
  }

  console.log('\n🏁 Proceso terminado.\n');
  rl.close();
  process.exit(0);
}

renameCategorias().catch(err => {
  console.error('❌ Error en el script:', err);
  rl.close();
  process.exit(1);
});
