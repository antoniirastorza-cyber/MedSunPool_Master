export const FIRESTORE_COLLECTIONS = {
  // User Management
  USUARIOS: 'usuarios',

  // Product Catalog
  PRODUCTOS: 'productos',
  CATEGORIAS_PRODUCTOS: 'categorias_productos',

  // Customer & Quotations
  CLIENTES: 'clientes',
  PRESUPUESTOS: 'presupuestos',

  // Warranties & Payment
  GARANTIAS: 'garantias',
  METODOS_PAGO: 'metodos_pago',

  // Waterproofing
  IMPERMEABILIZACIONES: 'impermeabilizaciones',
  IMPERMEABILIZACIONES_TIPOS: 'impermeabilizaciones_tipos',

  // Coatings
  RECUBRIMIENTOS: 'recubrimientos',
  RECUBRIMIENTOS_CATEGORIAS: 'recubrimientos_categorias',
  RECUBRIMIENTOS_MATERIALES: 'recubrimientos_materiales',
  RECUBRIMIENTOS_PRECIOS: 'recubrimientos_precios', // LEGACY

  // Crowns
  CORONACIONES: 'coronaciones',
  CORONACIONES_CATEGORIAS: 'coronaciones_categorias',
  CORONACIONES_MATERIALES: 'coronaciones_materiales',
  CORONACIONES_PRECIOS: 'coronaciones_precios', // LEGACY

  // Configuration & Pools
  CONFIGURACION_GENERAL: 'configuracion_general',
  PRECIOS_BASE_VASO: 'precios_base_vaso',
  PISCINAS_ESTANDAR: 'piscinas_estandar',

  // Filtration
  GRUPOS_FILTRACION: 'grupos_filtracion',
  COMPONENTES_FILTRACION: 'equipamiento_basico',

  // Nuevas Colecciones Maestras
  ILUMINACION: 'iluminacion_sistemas',
  ILUMINACION_COMPONENTES: 'iluminacion_componentes_auxiliares',
  CONFIGURACION_ILUMINACION: 'configuracion_iluminacion',
  CLIMATIZACION: 'climatizacion_sistemas',
  CLIMATIZACION_COMPONENTES: 'climatizacion_componentes_auxiliares',
  CONFIGURACION_CLIMATIZACION: 'configuracion_climatizacion',
  // Estructura, Cubiertas, Playas, Jacuzzis y Vaso
  CUBIERTAS: 'cubiertas',
  ESCALERAS: 'escaleras',
  PLAYAS: 'playas',
  JACUZZIS: 'jacuzzis',
  SISTEMAS_LIMPIEZA: 'sistemas_limpieza',
  // Limpieza y Robots
  LIMPIEZA_SISTEMAS_TRADICIONALES: 'limpieza_sistemas_tradicionales',
  ROBOTS_LIMPIADORES: 'robots_limpiadores',
  LIMPIEZA_COMPONENTES: 'limpieza_componentes_auxiliares',
  CONFIGURACION_LIMPIEZA: 'configuracion_limpieza',
  ACCESORIOS: 'accesorios',
  EQUIPAMIENTO_BASICO: 'equipamiento_basico',
  EQUIPAMIENTO_EXTRA: 'equipamiento_extra',
  TRATAMIENTO_AGUA: 'tratamiento_agua',
  OTROS_ACCESORIOS: 'otros_accesorios',
  OTROS: 'otros',

  // Audit
  AUDITORIAS: 'auditorias',

  // Features
  NOTIFICACIONES: 'notificaciones',
  NOTIFICACIONES_CONFIG: 'notificaciones_config',
  BASE_CONOCIMIENTO: 'base_conocimiento',
  MULTIMEDIA_PROYECTOS: 'multimedia_proyectos',
  MANUALES: 'manuales',
  CATALOGOS: 'catalogos',
  ANALISIS_TERRENO: 'analisis_terreno',
  GALERIA_INSTALACIONES: 'galeria_instalaciones',
} as const;
