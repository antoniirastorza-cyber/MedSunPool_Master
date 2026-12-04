import admin from 'firebase-admin';
import fs from 'fs';
import readline from 'readline';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function deleteDuplicates() {
  console.log('\n⚠️  ADVERTENCIA: ESTE SCRIPT ELIMINARÁ DOCUMENTOS DE FIRESTORE\n');

  if (!fs.existsSync('duplicate-analysis.json')) {
    console.error('❌ Primero ejecuta: node scripts/identifyDuplicates.mjs');
    process.exit(1);
  }

  const analysis = JSON.parse(fs.readFileSync('duplicate-analysis.json', 'utf8'));
  const duplicados = analysis.detalles.duplicados || [];

  console.log(`📋 Se eliminarán ${duplicados.length} documentos:\n`);
  duplicados.forEach(dup => {
    console.log(`  - ${dup.nombre} (${dup.tipo})`);
  });

  console.log('\n');
  const confirm = await question('¿Confirmas la eliminación? (escribir "SÍ" para continuar): ');

  if (confirm !== 'SÍ') {
    console.log('\n❌ Operación cancelada.\n');
    process.exit(0);
  }

  console.log('\n🗑️  Eliminando...\n');

  let eliminados = 0;
  let errores = 0;

  for (const dup of duplicados) {
    try {
      await db.collection('productos').doc(dup.id).delete();
      console.log(`✅ Eliminado: ${dup.nombre}`);
      eliminados++;
    } catch (error) {
      console.error(`❌ Error al eliminar ${dup.nombre}: ${error.message}`);
      errores++;
    }
  }

  console.log('\n📊 Resumen:');
  console.log(`   Eliminados: ${eliminados}`);
  console.log(`   Errores: ${errores}\n`);

  rl.close();
  process.exit(0);
}

deleteDuplicates().catch(console.error);
