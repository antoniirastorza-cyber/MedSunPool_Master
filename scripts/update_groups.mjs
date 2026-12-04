import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust path to point to root where serviceAccount-key.json is
const serviceAccountPath = path.join(__dirname, '..', 'serviceAccountkey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('❌ Service account key not found at:', serviceAccountPath);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// Collections to search for components
const COLLECTIONS = [
  'equipamiento_basico',
  'iluminacion_sistemas',
  'iluminacion_componentes_auxiliares',
  'limpieza_sistemas_tradicionales',
  'robots_limpiadores',
  'limpieza_componentes_auxiliares',
  'otros_accesorios',
];

async function updateGroups() {
  console.log('🚀 Updating Filtration Groups...');

  // 1. Build Index of all components
  console.log('🔍 Indexing components...');
  const componentIndex = new Map(); // ID -> { collection, type }

  for (const colName of COLLECTIONS) {
    const snapshot = await db.collection(colName).get();
    snapshot.forEach(doc => {
      const data = doc.data();
      componentIndex.set(doc.id, {
        collection: colName,
        type: data.tipo || 'otro',
        name: data.nombre,
      });
      // Also index by "productoId" if it exists, to support legacy refs?
      // Not sure if productoId is used in groups, usually it's "id" or "componenteId" which matches doc ID.
    });
    console.log(`   Indexed ${snapshot.size} items from ${colName}`);
  }

  // 2. Fetch Groups
  console.log('\n📦 Fetching groups...');
  const groupsSnapshot = await db.collection('grupos_filtracion').get();

  if (groupsSnapshot.empty) {
    console.log('⚠️ No groups found to update.');
    process.exit(0);
  }

  let updatedCount = 0;

  for (const groupDoc of groupsSnapshot.docs) {
    const groupData = groupDoc.data();
    const oldComponents = groupData.componentes || [];
    let hasChanges = false;

    const newComponents = oldComponents.map(comp => {
      // Try to find the component in our index
      // The group might store ID in 'componenteId', 'id', 'productoId'
      const compId = comp.componente_id || comp.componenteId || comp.id || comp.productoId;

      if (!compId) {
        console.warn(`   ⚠️  Group ${groupDoc.id}: Component without ID found.`);
        return comp; // Return as is, or remove?
      }

      const found = componentIndex.get(compId);

      if (found) {
        hasChanges = true;
        return {
          ...comp,
          coleccion: found.collection,
          tipo: found.type,
          id: compId, // Standardize on 'id'
          obligatorio: comp.obligatorio !== undefined ? comp.obligatorio : true,
          // Default to true for existing components in groups
        };
      } else {
        console.warn(
          `   ⚠️  Group ${groupDoc.id}: Component ${compId} NOT FOUND in new collections.`
        );
        // Keep it but mark as unknown or keep old structure?
        // Let's keep it but add a flag maybe? Or just leave as is.
        // If we leave as is, the frontend might break if it expects 'coleccion'.
        // Let's try to map generic types if possible, or default to equipamiento_basico if it looks like one.
        return {
          ...comp,
          coleccion: 'equipamiento_basico', // Fallback
          tipo: comp.tipo || 'otro',
          id: compId,
          obligatorio: true,
          _migrated_warning: 'Component not found in index',
        };
      }
    });

    if (hasChanges || oldComponents.length > 0) {
      // We update even if only formatting changed
      await db.collection('grupos_filtracion').doc(groupDoc.id).update({
        componentes_vinculados: newComponents, // New field name preferred? Prompt said 'componentes_vinculados'
        // But let's check what the prompt asked.
        // Prompt: "componentes_vinculados: [...]" in new structure.
        // Old was "componentes".
        // We should save to "componentes_vinculados" AND "componentes" (for backward comp?)
        // The prompt says "Después (nueva): componentes_vinculados".
        // So we write to 'componentes_vinculados'.

        componentes_vinculados: newComponents,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      updatedCount++;
    }
  }

  console.log(`\n✅ Updated ${updatedCount} groups.`);
  process.exit(0);
}

updateGroups().catch(console.error);
