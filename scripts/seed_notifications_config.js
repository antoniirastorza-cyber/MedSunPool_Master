const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = require('../serviceAccountkey.json');

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

const UserRole = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  VENDEDOR: 'vendedor',
  CLIENTE: 'cliente',
};

const defaultNotificationsConfig = [
  {
    id: 'notif_admin',
    role: UserRole.ADMIN,
    eventos: [
      {
        tipo: 'presupuesto_creado',
        habilitado: true,
        descripcion: 'Nuevo presupuesto creado',
        prioridad: 'media',
      },
      {
        tipo: 'presupuesto_aceptado',
        habilitado: true,
        descripcion: 'Presupuesto aceptado por cliente',
        prioridad: 'alta',
      },
      {
        tipo: 'presupuesto_rechazado',
        habilitado: true,
        descripcion: 'Presupuesto rechazado',
        prioridad: 'media',
      },
      {
        tipo: 'usuario_nuevo',
        habilitado: true,
        descripcion: 'Nuevo usuario registrado',
        prioridad: 'media',
      },
      {
        tipo: 'error_sistema',
        habilitado: true,
        descripcion: 'Error crítico del sistema',
        prioridad: 'alta',
      },
      {
        tipo: 'pago_recibido',
        habilitado: true,
        descripcion: 'Pago confirmado',
        prioridad: 'alta',
      },
    ],
    canales: ['app', 'email'],
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  {
    id: 'notif_manager',
    role: UserRole.MANAGER,
    eventos: [
      {
        tipo: 'presupuesto_creado',
        habilitado: true,
        descripcion: 'Nuevo presupuesto creado',
        prioridad: 'media',
      },
      {
        tipo: 'presupuesto_aceptado',
        habilitado: true,
        descripcion: 'Presupuesto aceptado',
        prioridad: 'alta',
      },
      {
        tipo: 'pago_recibido',
        habilitado: true,
        descripcion: 'Pago confirmado',
        prioridad: 'alta',
      },
    ],
    canales: ['app'],
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  {
    id: 'notif_vendedor',
    role: UserRole.VENDEDOR,
    eventos: [
      {
        tipo: 'presupuesto_aceptado',
        habilitado: true,
        descripcion: 'Presupuesto aceptado',
        prioridad: 'alta',
      },
      {
        tipo: 'pago_pendiente',
        habilitado: true,
        descripcion: 'Recordatorio de pago pendiente',
        prioridad: 'media',
      },
    ],
    canales: ['app'],
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  {
    id: 'notif_cliente',
    role: UserRole.CLIENTE,
    eventos: [],
    canales: [],
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
];

async function seedNotificationsConfig() {
  console.log('🔔 Seeding notifications configuration...');

  try {
    for (const config of defaultNotificationsConfig) {
      await db.collection('notificaciones_config').doc(config.id).set(config);
      console.log(`✅ Created config for role: ${config.role}`);
    }

    console.log('✅ Notifications configuration seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding notifications config:', error);
    process.exit(1);
  }
}

// Run the seed
seedNotificationsConfig()
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
