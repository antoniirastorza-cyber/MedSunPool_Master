import { db } from './firebase';
import { collection, getDocs, where, query } from 'firebase/firestore';

export const validarComponenteParaVolumen = (
  componente: any,
  volumePiscina: number
): { valido: boolean; mensaje: string } => {
  if (!componente.especificaciones?.volumen_piscina_minimo) {
    return { valido: true, mensaje: 'OK' };
  }

  const min = componente.especificaciones.volumen_piscina_minimo;
  const max = componente.especificaciones.volumen_piscina_maximo;

  if (volumePiscina < min) {
    return {
      valido: false,
      mensaje: '❌ Mínimo: ' + min + 'm³. Tu piscina: ' + volumePiscina + 'm³',
    };
  }

  if (max && volumePiscina > max) {
    return {
      valido: false,
      mensaje: '❌ Máximo: ' + max + 'm³. Tu piscina: ' + volumePiscina + 'm³',
    };
  }

  return { valido: true, mensaje: 'OK' };
};
export const obtenerComponentesValidos = (componentes: any[], volumePiscina: number): any[] => {
  return componentes.filter(comp => {
    const validacion = validarComponenteParaVolumen(comp, volumePiscina);
    return validacion.valido;
  });
};

export const obtenerBombasValidas = async (volumePiscina: number): Promise<any[]> => {
  try {
    const q = query(
      collection(db, 'equipamiento_basico'),
      where('tipo', '==', 'bomba'),
      where('activo', '==', true)
    );

    const snapshot = await getDocs(q);
    const bombas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return obtenerComponentesValidos(bombas, volumePiscina);
  } catch (error) {
    console.error('Error obteniendo bombas:', error);
    return [];
  }
};

export const obtenerRobotsValidos = async (volumePiscina: number): Promise<any[]> => {
  try {
    const q = query(collection(db, 'robots_limpiadores'), where('activo', '==', true));

    const snapshot = await getDocs(q);
    const robots = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        especificaciones: {
          ...data.especificaciones,
          volumen_piscina_minimo: 0,
          volumen_piscina_maximo: data.especificaciones?.volumen_maximo_m3,
        },
      };
    });

    return obtenerComponentesValidos(robots, volumePiscina);
  } catch (error) {
    console.error('Error obteniendo robots:', error);
    return [];
  }
};
