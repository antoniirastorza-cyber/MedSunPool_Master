import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';

export {
  geminiAnalyzeTerrain,
  geminiBusinessInsights,
  geminiChat,
  geminiFindLocations,
  geminiGeneratePoolDesign,
  geminiIntegratePool,
} from './geminiProxy';

// Initialize Firebase Admin SDK (only once)
if (!admin.apps.length) {
  admin.initializeApp();
}

// Firestore instance
const db = admin.firestore();

// Valid user roles
const VALID_ROLES = ['admin', 'manager', 'vendedor', 'cliente'] as const;
type UserRole = (typeof VALID_ROLES)[number];

/**
 * Request data interface for createUser callable function
 */
interface CreateUserData {
  email: string;
  displayName?: string;
  role: UserRole;
  sendWelcomeEmail?: boolean;
}

/**
 * Response interface for createUser callable function
 */
interface CreateUserResponse {
  success: boolean;
  uid: string;
  email: string;
  message: string;
}

/**
 * Cloud Function to create a new user (HTTPS Callable)
 * Only accessible by ADMIN users
 */
export const createUser = functions.https.onCall(
  async (request: functions.https.CallableRequest<CreateUserData>): Promise<CreateUserResponse> => {
    const data = request.data;
    const context = request;

    // 1. Verify authentication
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'El usuario debe estar autenticado para crear usuarios.'
      );
    }

    const callerUid = context.auth.uid;

    // 2. Verify caller is ADMIN
    try {
      const callerDoc = await db.collection('usuarios').doc(callerUid).get();

      if (!callerDoc.exists) {
        throw new functions.https.HttpsError(
          'permission-denied',
          'Usuario no encontrado en la base de datos.'
        );
      }

      const callerData = callerDoc.data();
      if (callerData?.role !== 'admin') {
        throw new functions.https.HttpsError(
          'permission-denied',
          'Solo los administradores pueden crear usuarios.'
        );
      }
    } catch (error: unknown) {
      if (error instanceof functions.https.HttpsError) {
        throw error;
      }
      console.error('Error verificando permisos del usuario:', error);
      throw new functions.https.HttpsError('internal', 'Error al verificar permisos del usuario.');
    }

    // 3. Validate input data
    const { email, displayName, role, sendWelcomeEmail } = data;

    if (!email || typeof email !== 'string') {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'El email es requerido y debe ser una cadena de texto.'
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'El formato del email no es válido.'
      );
    }

    if (!role || !VALID_ROLES.includes(role)) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        `El rol debe ser uno de: ${VALID_ROLES.join(', ')}`
      );
    }

    // 4. Check if email already exists
    try {
      await admin.auth().getUserByEmail(email);
      // If we get here, user exists
      throw new functions.https.HttpsError(
        'already-exists',
        'Ya existe un usuario con este email.'
      );
    } catch (error: unknown) {
      // If error is HttpsError we just threw, rethrow it
      if (error instanceof functions.https.HttpsError) {
        throw error;
      }
      // If error is "user not found" from Auth, that's good - proceed
      const authError = error as { code?: string };
      if (authError.code !== 'auth/user-not-found') {
        console.error('Error verificando email existente:', error);
        throw new functions.https.HttpsError(
          'internal',
          'Error al verificar si el email ya existe.'
        );
      }
      // User not found is expected - continue
    }

    // 5. Create user in Firebase Authentication
    let userRecord: admin.auth.UserRecord;
    try {
      userRecord = await admin.auth().createUser({
        email: email,
        emailVerified: false,
        displayName: displayName || null,
        disabled: false,
      });

      console.log('Usuario creado en Auth:', userRecord.uid);
    } catch (error: unknown) {
      console.error('Error creando usuario en Auth:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      throw new functions.https.HttpsError(
        'internal',
        `Error al crear usuario en Authentication: ${errorMessage}`
      );
    }

    // 6. Create user document in Firestore
    try {
      const userDoc = {
        uid: userRecord.uid,
        email: email,
        nombreMostrado: displayName || email.split('@')[0],
        role: role,
        rol: role, // Legacy compatibility
        activo: true,
        createdBy: callerUid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        fechaRegistro: admin.firestore.FieldValue.serverTimestamp(),
      };

      await db.collection('usuarios').doc(userRecord.uid).set(userDoc);
      console.log('Usuario creado en Firestore:', userRecord.uid);
    } catch (error: unknown) {
      // Rollback: delete the Auth user if Firestore creation fails
      console.error('Error creando documento en Firestore, eliminando usuario de Auth:', error);
      try {
        await admin.auth().deleteUser(userRecord.uid);
      } catch (deleteError) {
        console.error('Error al hacer rollback del usuario:', deleteError);
      }

      throw new functions.https.HttpsError(
        'internal',
        'Error al crear el documento del usuario en Firestore.'
      );
    }

    // 7. Send password reset email (optional)
    if (sendWelcomeEmail) {
      try {
        const resetLink = await admin.auth().generatePasswordResetLink(email);
        console.log('Password reset link generado:', resetLink);
        // TODO: Aquí podrías integrar un servicio de email (SendGrid, etc.)
        // Por ahora solo lo logueamos
      } catch (error) {
        console.error('Error generando link de reset:', error);
        // No lanzamos error aquí, el usuario fue creado exitosamente
      }
    }

    // 8. Return success response
    return {
      success: true,
      uid: userRecord.uid,
      email: userRecord.email || email,
      message: 'Usuario creado exitosamente',
    };
  }
);
