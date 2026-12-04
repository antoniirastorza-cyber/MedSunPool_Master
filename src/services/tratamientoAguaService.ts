import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { TratamientoAguaItem } from '../types/tratamiento';
import { db } from './firebase';

const COL_TRATAMIENTO = FIRESTORE_COLLECTIONS.TRATAMIENTO_AGUA;
const COL_LIMPIEZA_COMP = FIRESTORE_COLLECTIONS.LIMPIEZA_COMPONENTES;

// ============================================================
// LECTURA
// ============================================================

export async function getTratamientoAguaItems(): Promise<TratamientoAguaItem[]> {
  const q = query(collection(db, COL_TRATAMIENTO));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as TratamientoAguaItem);
}

export async function getTratamientoAguaItemById(id: string): Promise<TratamientoAguaItem | null> {
  const docRef = doc(db, COL_TRATAMIENTO, id);
  const snap = await getDoc(docRef);
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as TratamientoAguaItem) : null;
}

// ============================================================
// ESCRITURA
// ============================================================

export async function saveTratamientoAguaItem(item: Partial<TratamientoAguaItem>): Promise<void> {
  const id = item.id || `trata_${Date.now()}`;
  await setDoc(doc(db, COL_TRATAMIENTO, id), { ...item, id }, { merge: true });
}

export async function deleteTratamientoAguaItem(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_TRATAMIENTO, id));
}

// ============================================================
// MIGRACIÓN Y SEEDING
// ============================================================

/**
 * Mueve los items específicos de limpieza a tratamiento_agua.
 * Se puede ejecutar manualmente o como parte del seed.
 */
export async function migrateFromLimpieza(): Promise<void> {
  const itemsToMigrate = [
    'dosificador_automatico',
    'enzimas_piscina',
    'tabletas_cloro_5kg',
    'test_kit_ph_cloro',
  ];

  const batch = writeBatch(db);
  let migratedCount = 0;

  for (const id of itemsToMigrate) {
    // 1. Leer de Limpieza
    const docRefLimpieza = doc(db, COL_LIMPIEZA_COMP, id);
    const snap = await getDoc(docRefLimpieza);

    if (snap.exists()) {
      const data = snap.data();

      // 2. Transformar/Adaptar dato si es necesario
      const newItem: TratamientoAguaItem = {
        id: data.id,
        nombre: data.nombre,
        tipo: mapTipoLimpiezaToTratamiento(data.tipo),
        precio: data.precio,
        activo: data.activo,
        especificaciones: {}, // Datos básicos no tenían especificaciones complejas
        descripcion: 'Migrado desde limpieza',
        volumenMin: 0,
        volumenMax: 150, // Default amplio
      };

      // 3. Escribir en Tratamiento
      const docRefTratamiento = doc(db, COL_TRATAMIENTO, id);
      batch.set(docRefTratamiento, newItem);

      // 4. Borrar de Limpieza
      batch.delete(docRefLimpieza);
      migratedCount++;
    }
  }

  if (migratedCount > 0) {
    await batch.commit();
    console.log(`Migrados ${migratedCount} items de limpieza a tratamiento_agua.`);
  } else {
    console.log('No se encontraron items pendientes de migración en limpieza.');
  }
}

function mapTipoLimpiezaToTratamiento(tipoLimpieza: string): string {
  switch (tipoLimpieza) {
    case 'quimico':
      return 'quimico';
    case 'test':
      return 'test';
    case 'dosificador':
      return 'dosificador';
    default:
      return 'otro';
  }
}

export async function seedTratamientoAgua(): Promise<void> {
  console.log('Seeding tratamiento_agua data...');

  // 1. Ejecutar migración primero para asegurar limpieza
  await migrateFromLimpieza();

  // 2. Nuevos Items Avanzados (12 items)
  const newItems: TratamientoAguaItem[] = [
    // ELECTROLISIS
    {
      id: 'electrolisis_salina_20gh',
      nombre: 'Electrolisis Salina 20g/h',
      tipo: 'electrolisis',
      precio: 950,
      activo: true,
      volumenMin: 0,
      volumenMax: 50,
      especificaciones: { produccion_cloro_gh: 20 },
    },
    {
      id: 'electrolisis_salina_30gh',
      nombre: 'Electrolisis Salina 30g/h',
      tipo: 'electrolisis',
      precio: 1250,
      activo: true,
      volumenMin: 50,
      volumenMax: 90,
      especificaciones: { produccion_cloro_gh: 30 },
    },
    {
      id: 'electrolisis_salina_50gh',
      nombre: 'Electrolisis Salina 50g/h',
      tipo: 'electrolisis',
      precio: 1950,
      activo: true,
      volumenMin: 90,
      volumenMax: 150,
      especificaciones: { produccion_cloro_gh: 50 },
    },

    // REGULADORES PH
    {
      id: 'regulador_ph_basico',
      nombre: 'Regulador pH Básico',
      tipo: 'regulador_ph',
      precio: 350,
      activo: true,
      volumenMin: 0,
      volumenMax: 60,
      especificaciones: { tipo_bomba: 'peristaltica', caudal_lh: 1.5 },
    },
    {
      id: 'regulador_ph_pro',
      nombre: 'Regulador pH Pro',
      tipo: 'regulador_ph',
      precio: 480,
      activo: true,
      volumenMin: 60,
      volumenMax: 150,
      especificaciones: { tipo_bomba: 'peristaltica_reforzada', caudal_lh: 3.0 },
    },

    // REGULADORES REDOX (Control Cloro)
    {
      id: 'regulador_redox_basico',
      nombre: 'Control Redox Básico',
      tipo: 'regulador_redox',
      precio: 400,
      activo: true,
      volumenMin: 0,
      volumenMax: 80,
      especificaciones: {},
    },

    // UV
    {
      id: 'lampara_uv_40w',
      nombre: 'Lámpara UV 40W',
      tipo: 'uv',
      precio: 550,
      activo: true,
      volumenMin: 0,
      volumenMax: 40,
      especificaciones: { potencia: 40 },
    },
    {
      id: 'lampara_uv_80w',
      nombre: 'Lámpara UV 80W',
      tipo: 'uv',
      precio: 850,
      activo: true,
      volumenMin: 40,
      volumenMax: 90,
      especificaciones: { potencia: 80 },
    },

    // HIDRÓLISIS
    {
      id: 'hidrolisis_magnesium_plus',
      nombre: 'Sistema Hidrólisis Magnesium',
      tipo: 'hidrolisis',
      precio: 2100,
      activo: true,
      volumenMin: 0,
      volumenMax: 80,
      especificaciones: { mineral: 'magnesio' },
    },

    // EXTRAS
    {
      id: 'bomba_dosificadora_floculante',
      nombre: 'Bomba Dosificadora Floculante',
      tipo: 'dosificador',
      precio: 280,
      activo: true,
      volumenMin: 40,
      volumenMax: 200,
      especificaciones: {},
    },
    {
      id: 'fotometro_digital',
      nombre: 'Fotómetro Digital Profesional',
      tipo: 'testador',
      precio: 150,
      activo: true,
      volumenMin: 0,
      volumenMax: 1000,
      especificaciones: {},
    },
    {
      id: 'control_nivel_automatico',
      nombre: 'Control de Nivel Automático',
      tipo: 'regulador_nivel',
      precio: 320,
      activo: true,
      volumenMin: 0,
      volumenMax: 1000,
      especificaciones: {},
    },
  ];

  for (const item of newItems) {
    await setDoc(doc(db, COL_TRATAMIENTO, item.id), item);
  }

  console.log('Tratamiento de Agua seeded successfully.');
}
