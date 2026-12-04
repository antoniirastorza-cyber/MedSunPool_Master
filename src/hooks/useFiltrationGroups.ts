import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { db } from '../services/firebase';
import { GrupoFiltracion } from '../types';

export const useFiltrationGroups = () => {
  const [groups, setGroups] = useState<GrupoFiltracion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchGroups = async () => {
      setLoading(true);
      try {
        // Usar constante en vez de hardcoded
        const q = query(
          collection(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION),
          where('activo', '==', true)
        );

        const snapshot = await getDocs(q);

        const loadedGroups = snapshot.docs.map(doc => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            nombre: data.nombre,
            referencia: data.referencia || data.numero, // Fallback por si el campo varía
            numero: data.referencia || data.numero,
            precio: data.precio_base || data.precio,
            volumenMin: data.rango_volumen?.minimo || data.volumenMin,
            volumenMax: data.rango_volumen?.maximo || data.volumenMax,
            componentes: data.componentes || [],
            visible: true,
          } as any; // Cast flexible para adaptar al tipo interno
        });

        // Ordenar por volumen mínimo
        loadedGroups.sort((a, b) => a.volumenMin - b.volumenMin);

        setGroups(loadedGroups);
        setError(null);
      } catch (err: any) {
        console.error('Error leyendo grupos_filtracion:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, []);

  return { groups, loading, error };
};
