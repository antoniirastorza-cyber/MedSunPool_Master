import admin from 'firebase-admin';
import fs from 'fs';

const serviceAccount = JSON.parse(
  fs.readFileSync('./serviceAccount-key.json', 'utf8')
);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// 🔧 EDITA AQUÍ LAS CATEGORÍAS QUE QUIERES CREAR
const CATEGORIAS = [
  {
    id: 'piscinas_estandar',
    nombre: 'Piscinas Estándar',
    descripcion: 'Modelos predefinidos de piscinas',
    icono: 'Waves',
    orden: 1
  },
  {
    id: 'equipamiento_basico',
    nombre: 'Equipamiento Básico',
    descripcion: 'Equipamiento incluido automáticamente',
    icono: 'Settings',
    orden: 2
  },
  {
    id: 'equipamiento_extra',
    nombre: 'Equipamiento Extra',
    descripcion: 'Equipamiento adicional opcional',
    icono: 'Plus',
    orden: 3
  },
  {
    id: 'recubrimientos',
    nombre: 'Recubrimientos',
    descripcion: 'Gresite y baldosas',
    icono: 'Paintbrush',
    orden: 4
  },
  {
    id: 'coronaciones',
    nombre: 'Coronaciones',
    descripcion: 'Acabados de borde de piscina',
    icono: 'Crown',
    orden: 5
  },
  {
    id: 'escaleras',
    nombre: 'Escaleras',
    descripcion: 'Escaleras interiores y exteriores',
    icono: 'ArrowUpDown',
    orden: 6
  },
  {
    id: 'sistemas_filtracion',
    nombre: 'Sistemas de Filtración',
    descripcion: 'Bombas y sistemas de filtrado',
    icono: 'Filter',
    orden: 7
  },
  {
    id: 'sistemas_limpieza',
    nombre: 'Sistemas de Limpieza',
    descripcion: 'Robots y limpiadores automáticos',
    icono: 'Sparkles',
    orden: 8
  },
  {
    id: 'iluminacion',
    nombre: 'Iluminación',
    descripcion: 'Focos y sistemas de iluminación LED',
    icono: 'Lightbulb',
    orden: 9
  },
  {
    id: 'climatizacion',
    nombre: 'Climatización',
    descripcion: 'Bombas de calor y calentadores',
    icono: 'Thermometer',
    orden: 10
  },
  {
    id: 'cubiertas',
    nombre: 'Cubiertas',
    descripcion: 'Cubiertas automáticas y manuales',
    icono: 'Layers',
    orden: 11
  },
  {
    id: 'accesorios',
    nombre: 'Accesorios',
    descripcion: 'Accesorios diversos para piscinas',
    icono: 'Package',
    orden: 12
  },
  {
    id: 'otros',
    nombre: 'Otros',
    descripcion: 'Otros productos no categorizados',
    icono: 'MoreHorizontal',
    orden: 13
  }
];

async function main() {
  console.log('\n🧩 CREANDO CATEGORÍAS EN "categorias_productos"\n');

  const colRef = db.collection('categorias_productos');

  for (const cat of CATEGORIAS) {
    const ref = colRef.doc(cat.id);
    const snap = await ref.get();

    if (snap.exists) {
      console.log(`ℹ️  Ya existe: ${cat.id} (${cat.nombre}) → se deja tal cual`);
      continue;
    }

    const now = new Date();

    await ref.set({
      activa: true,
      nombre: cat.nombre,
      descripcion: cat.descripcion,
      icono: cat.icono,
      orden: cat.orden,
      createdAt: now,
      updatedAt: now
    });

    console.log(`✅ Creada categoría: ${cat.id} (${cat.nombre})`);
  }

  console.log('\n🏁 Categorías iniciales creadas.\n');
  process.exit(0);
}

main().catch(err => {
  console.error('❌ Error creando categorías:', err);
  process.exit(1);
});
