import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';

/**
 * Sends a password reset email to the user.
 * @param email The user's email address.
 */
export const requestPasswordReset = async (email: string): Promise<void> => {
  try {
    // Standard Firebase flow
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    console.error('Error sending password reset email:', error);
    // Re-throw specific errors if needed, or handle generically
    if (error.code === 'auth/user-not-found') {
      throw new Error('No existe ningún usuario con este correo electrónico.');
    }
    throw new Error('Error al enviar el correo de recuperación. Inténtelo más tarde.');
  }
};
