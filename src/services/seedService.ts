import { doc, setDoc } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { db } from './firebase';

export const seedDatabase = async () => {
  console.log('Iniciando carga de datos maestros...');
  // ... (código existente de seedDatabase para materiales, se mantiene igual o se puede omitir si no se pide cambio aquí)
  // Para brevedad, mantengo solo la función solicitada seedFiltrationSystem abajo
};

export const seedFiltrationSystem = async () => {
  console.log('--- INICIANDO SEED DE FILTRACIÓN (V3 FINAL) ---');

  // 1. PRODUCTOS TÉCNICOS (Colección 'productos')
  // Usamos IDs fijos para asegurar la vinculación
  const componentesIngenieria = [
    // FILTROS
    {
      id: 'filtro-rapido-500',
      nombre: 'Filtro Rápido Sílex Ø500mm',
      categoria: 'Filtros',
      precioBase: 450,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'filtro-rapido-600',
      nombre: 'Filtro Rápido Sílex Ø600mm',
      categoria: 'Filtros',
      precioBase: 550,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'filtro-rapido-700',
      nombre: 'Filtro Rápido Sílex Ø700mm',
      categoria: 'Filtros',
      precioBase: 680,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'filtro-rapido-800',
      nombre: 'Filtro Rápido Sílex Ø800mm',
      categoria: 'Filtros',
      precioBase: 850,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'filtro-rapido-900',
      nombre: 'Filtro Rápido Sílex Ø900mm',
      categoria: 'Filtros',
      precioBase: 1050,
      activo: true,
      metodoCalculo: 'unidad',
    },
    // BOMBAS
    {
      id: 'bomba-05cv',
      nombre: 'Electrobomba Autoaspirante 0.5CV',
      categoria: 'Bombas',
      precioBase: 320,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'bomba-1cv',
      nombre: 'Electrobomba Autoaspirante 1CV',
      categoria: 'Bombas',
      precioBase: 420,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'bomba-15cv',
      nombre: 'Electrobomba Autoaspirante 1.5CV',
      categoria: 'Bombas',
      precioBase: 580,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'bomba-2cv',
      nombre: 'Electrobomba Autoaspirante 2CV',
      categoria: 'Bombas',
      precioBase: 750,
      activo: true,
      metodoCalculo: 'unidad',
    },
    {
      id: 'bomba-3cv',
      nombre: 'Electrobomba Autoaspirante 3CV',
      categoria: 'Bombas',
      precioBase: 950,
      activo: true,
      metodoCalculo: 'unidad',
    },
    // ACCESORIOS
    { id: 'skimmer-2', nombre: 'Skimmer 2"', categoria: 'Skimmers', precioBase: 85, activo: true },
    {
      id: 'skimmer-25',
      nombre: 'Skimmer 2.5"',
      categoria: 'Skimmers',
      precioBase: 110,
      activo: true,
    },
    {
      id: 'boquilla-1',
      nombre: 'Boquilla Retorno 1"',
      categoria: 'Boquillas',
      precioBase: 25,
      activo: true,
    },
    {
      id: 'boquilla-15',
      nombre: 'Boquilla Retorno 1.5"',
      categoria: 'Boquillas',
      precioBase: 35,
      activo: true,
    },
    {
      id: 'boquilla-2',
      nombre: 'Boquilla Retorno 2"',
      categoria: 'Boquillas',
      precioBase: 50,
      activo: true,
    },
    {
      id: 'desague-2',
      nombre: 'Desagüe Fondo 2"',
      categoria: 'Desagües',
      precioBase: 60,
      activo: true,
    },
    {
      id: 'desague-25',
      nombre: 'Desagüe Fondo 2.5"',
      categoria: 'Desagües',
      precioBase: 75,
      activo: true,
    },
    {
      id: 'desague-3',
      nombre: 'Desagüe Fondo 3"',
      categoria: 'Desagües',
      precioBase: 95,
      activo: true,
    },
    {
      id: 'toma-limpiafondos-2',
      nombre: 'Toma Limpiafondos 2"',
      categoria: 'Accesorios Vaso',
      precioBase: 45,
      activo: true,
    },
    {
      id: 'valvula-selectora-6v',
      nombre: 'Válvula Selectora 6 Vías',
      categoria: 'Fontanería',
      precioBase: 180,
      activo: true,
    },
  ];

  // 2. GRUPOS DE FILTRACIÓN (Colección 'grupos_filtracion')
  const groups = [
    {
      id: 'gf-25',
      referencia: 'GF-25',
      nombre: 'Grupo 1 (Hasta 30 m³)',
      descripcion: 'Configuración estándar para piscinas pequeñas.',
      rango_volumen: { minimo: 0, maximo: 30 },
      precio_base: 1850,
      activo: true,
      recomendado: false,
      componentes: [
        { tipo: 'Filtro', cantidad: 1, componente_id: 'filtro-rapido-500' },
        { tipo: 'Bomba', cantidad: 1, componente_id: 'bomba-05cv' },
        { tipo: 'Skimmer', cantidad: 2, componente_id: 'skimmer-2' },
        { tipo: 'Boquilla', cantidad: 2, componente_id: 'boquilla-1' },
        { tipo: 'Desagüe', cantidad: 1, componente_id: 'desague-2' },
        { tipo: 'Accesorio', cantidad: 1, componente_id: 'toma-limpiafondos-2' },
        { tipo: 'Cuadro', cantidad: 1, componente_id: 'valvula-selectora-6v' },
      ],
    },
    {
      id: 'gf-50',
      referencia: 'GF-50',
      nombre: 'Grupo 2 (30-50 m³)',
      descripcion: 'Estándar residencial.',
      rango_volumen: { minimo: 30, maximo: 50 },
      precio_base: 2350,
      activo: true,
      recomendado: true,
      componentes: [
        { tipo: 'Filtro', cantidad: 1, componente_id: 'filtro-rapido-600' },
        { tipo: 'Bomba', cantidad: 1, componente_id: 'bomba-1cv' },
        { tipo: 'Skimmer', cantidad: 2, componente_id: 'skimmer-2' },
        { tipo: 'Boquilla', cantidad: 3, componente_id: 'boquilla-1' },
        { tipo: 'Desagüe', cantidad: 1, componente_id: 'desague-2' },
        { tipo: 'Accesorio', cantidad: 1, componente_id: 'toma-limpiafondos-2' },
        { tipo: 'Cuadro', cantidad: 1, componente_id: 'valvula-selectora-6v' },
      ],
    },
    {
      id: 'gf-75',
      referencia: 'GF-75',
      nombre: 'Grupo 3 (50-80 m³)',
      descripcion: 'Para piscinas medianas.',
      rango_volumen: { minimo: 50, maximo: 80 },
      precio_base: 2950,
      activo: true,
      recomendado: false,
      componentes: [
        { tipo: 'Filtro', cantidad: 1, componente_id: 'filtro-rapido-700' },
        { tipo: 'Bomba', cantidad: 1, componente_id: 'bomba-15cv' },
        { tipo: 'Skimmer', cantidad: 3, componente_id: 'skimmer-2' },
        { tipo: 'Boquilla', cantidad: 4, componente_id: 'boquilla-15' },
        { tipo: 'Desagüe', cantidad: 1, componente_id: 'desague-25' },
        { tipo: 'Accesorio', cantidad: 1, componente_id: 'toma-limpiafondos-2' },
        { tipo: 'Cuadro', cantidad: 1, componente_id: 'valvula-selectora-6v' },
      ],
    },
    {
      id: 'gf-100',
      referencia: 'GF-100',
      nombre: 'Grupo 4 (80-120 m³)',
      descripcion: 'Alta capacidad.',
      rango_volumen: { minimo: 80, maximo: 120 },
      precio_base: 3650,
      activo: true,
      recomendado: false,
      componentes: [
        { tipo: 'Filtro', cantidad: 1, componente_id: 'filtro-rapido-800' },
        { tipo: 'Bomba', cantidad: 1, componente_id: 'bomba-2cv' },
        { tipo: 'Skimmer', cantidad: 4, componente_id: 'skimmer-2' },
        { tipo: 'Boquilla', cantidad: 5, componente_id: 'boquilla-15' },
        { tipo: 'Desagüe', cantidad: 1, componente_id: 'desague-3' },
        { tipo: 'Accesorio', cantidad: 1, componente_id: 'toma-limpiafondos-2' },
        { tipo: 'Cuadro', cantidad: 1, componente_id: 'valvula-selectora-6v' },
      ],
    },
    {
      id: 'gf-150',
      referencia: 'GF-150',
      nombre: 'Grupo 5 (120-200 m³)',
      descripcion: 'Grandes volúmenes.',
      rango_volumen: { minimo: 120, maximo: 200 },
      precio_base: 6200,
      activo: true,
      recomendado: false,
      componentes: [
        { tipo: 'Filtro', cantidad: 1, componente_id: 'filtro-rapido-900' },
        { tipo: 'Bomba', cantidad: 1, componente_id: 'bomba-3cv' },
        { tipo: 'Skimmer', cantidad: 5, componente_id: 'skimmer-25' },
        { tipo: 'Boquilla', cantidad: 6, componente_id: 'boquilla-2' },
        { tipo: 'Desagüe', cantidad: 2, componente_id: 'desague-3' },
        { tipo: 'Accesorio', cantidad: 2, componente_id: 'toma-limpiafondos-2' },
        { tipo: 'Cuadro', cantidad: 1, componente_id: 'valvula-selectora-6v' },
      ],
    },
  ];

  try {
    console.log(`[SEED] Escribiendo ${componentesIngenieria.length} productos...`);
    // 1. Escribir Productos
    const productPromises = componentesIngenieria.map(comp =>
      setDoc(doc(db, FIRESTORE_COLLECTIONS.PRODUCTOS, comp.id), comp, { merge: true })
    );
    await Promise.all(productPromises);

    console.log(`[SEED] Escribiendo ${groups.length} grupos en 'grupos_filtracion'...`);
    // 2. Escribir Grupos en la colección CORRECTA: grupos_filtracion
    const groupPromises = groups.map(group =>
      setDoc(doc(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION, group.id), group, { merge: true })
    );
    await Promise.all(groupPromises);

    console.log('¡SEED COMPLETADO CON ÉXITO!');
    return true;
  } catch (error) {
    console.error('FATAL ERROR en seedFiltrationSystem:', error);
    throw error;
  }
};
