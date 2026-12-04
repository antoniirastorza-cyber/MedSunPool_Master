import { getFunctions, httpsCallable } from 'firebase/functions';
import { UserRole } from '../types';

/**
 * Payload for creating a new user via Cloud Function
 */
export interface CreateUserPayload {
  email: string;
  role: UserRole;
  displayName?: string;
  sendWelcomeEmail?: boolean;
}

/**
 * Response from createUser Cloud Function
 */
interface CreateUserResponse {
  success: boolean;
  uid?: string;
  email?: string;
  message?: string;
  error?: string;
  code?: string;
}

/**
 * Creates a new user account using Firebase Cloud Function.
 * This approach uses Admin SDK on the server to avoid session conflicts.
 *
 * @param payload User creation data
 * @returns UID of the created user
 * @throws Error if creation fails
 */
export const createUserAccount = async (payload: CreateUserPayload): Promise<string> => {
  try {
    const functions = getFunctions();
    const createUserFn = httpsCallable<CreateUserPayload, CreateUserResponse>(
      functions,
      'createUser'
    );

    const result = await createUserFn(payload);
    const data = result.data;

    if (!data.success || !data.uid) {
      throw new Error(data.error || 'Error desconocido al crear usuario');
    }

    return data.uid;
  } catch (error: any) {
    console.error('Error creating user:', error);

    // Parse Firebase Function errors
    if (error.code === 'functions/unauthenticated') {
      throw new Error('Debes estar autenticado para crear usuarios');
    }
    if (error.code === 'functions/permission-denied') {
      throw new Error('No tienes permisos para crear usuarios');
    }
    if (error.code === 'functions/already-exists') {
      throw new Error('El email ya está registrado en el sistema');
    }
    if (error.code === 'functions/invalid-argument') {
      throw new Error('Datos inválidos. Verifica email y rol');
    }

    throw new Error(error.message || 'Error al crear el usuario');
  }
};
