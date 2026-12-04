import { Edit, Layout, Plus, Ruler, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import PiscinaEstandarForm from '../../components/piscinas/PiscinaEstandarForm';
import { useAuth } from '../../contexts/AuthContext';
import { getConfig } from '../../services/configuracionService';
import { deletePiscina, getPiscinas, savePiscina } from '../../services/piscinasEstandarService';
import { ConfiguracionGeneral, PiscinaEstandar, UserRole } from '../../types';

const PiscinasAdmin: React.FC = () => {
  const { currentUser } = useAuth();
  const [pools, setPools] = useState<PiscinaEstandar[]>([]);
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPool, setEditingPool] = useState<PiscinaEstandar | null>(null);

  const isAdmin = currentUser?.role === UserRole.ADMIN;

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [poolsData, configData] = await Promise.all([getPiscinas(!isAdmin), getConfig()]);
        setPools(poolsData);
        setConfig(configData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [isAdmin]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [poolsData, configData] = await Promise.all([getPiscinas(!isAdmin), getConfig()]);
      setPools(poolsData);
      setConfig(configData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Eliminar esta piscina estándar?')) {
      await deletePiscina(id);
      loadData();
    }
  };

  const handleToggleStatus = async (pool: PiscinaEstandar, newVal: boolean) => {
    // Optimistic Update
    const prevPools = [...pools];
    setPools(prev => prev.map(p => (p.id === pool.id ? { ...p, activo: newVal } : p)));

    try {
      await savePiscina({ ...pool, activo: newVal });
    } catch (e) {
      alert('Error actualizando estado');
      setPools(prevPools);
    }
  };

  const calculateSurfaceOnTheFly = (pool: PiscinaEstandar): number => {
    // Helper para piscinas antiguas que no tengan superficie guardada
    const L = Number(pool.largo) || 0;
    const W = Number(pool.ancho) || 0;
    const L2 = Number(pool.largo2) || 0;
    const W2 = Number(pool.ancho2) || 0;
    const Dmin = Number(pool.profundidadMin) || 0;
    const Dmax = Number(pool.profundidadMax) || 0;
    const avgDepth = (Dmin + Dmax) / 2;

    let floorArea = 0;
    let perimeter = 0;

    if (pool.forma === 'rectangular') {
      floorArea = L * W;
      perimeter = 2 * (L + W);
    } else if (pool.forma === 'ovalada') {
      floorArea = Math.PI * (L / 2) * (W / 2);
      const a = L / 2;
      const b = W / 2;
      perimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    } else if (pool.forma === 'rinon') {
      floorArea = L * W * 0.85;
      perimeter = 2 * (L + W);
    } else if (pool.forma === 'L') {
      floorArea = L * W + L2 * W2;
      perimeter = 2 * (Math.max(L, L2) + Math.max(W, W2)) + 2;
    } else {
      // Default rectangular fallback
      floorArea = L * W;
      perimeter = 2 * (L + W);
    }

    return floorArea + perimeter * avgDepth;
  };

  const getDisplayPrice = (pool: PiscinaEstandar) => {
    // 1. Check Priority Price (Admin Override)
    if (pool.precioPrioritario && pool.precioPrioritario > 0) {
      return (
        <div className="flex flex-col items-end">
          <span className="text-orange-600 font-bold" title="Precio Prioritario (Fijo)">
            {pool.precioPrioritario.toLocaleString()}€
          </span>
          <span className="text-[10px] text-gray-400">Prioritario</span>
        </div>
      );
    }

    // 2. Dynamic Calc (Superficie Húmeda * Config Price M2)
    if (config && config.precioBaseM2 > 0) {
      const superficie = pool.superficie || calculateSurfaceOnTheFly(pool);
      if (superficie > 0) {
        const calc = superficie * config.precioBaseM2;
        return (
          <div className="flex flex-col items-end">
            <span className="text-navy font-mono font-bold">
              {calc.toLocaleString(undefined, { maximumFractionDigits: 0 })}€
            </span>
            <span className="text-[10px] text-gray-400">Calculado</span>
          </div>
        );
      }
    }
    return <span className="text-gray-400">-</span>;
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Layout className="text-cyan" /> Piscinas Estándar
          </h1>
          <p className="text-sm text-gray-500">
            Modelos de vaso predefinidos y dimensiones estándar.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setEditingPool(null);
              setIsModalOpen(true);
            }}
            className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#152e4d]"
          >
            <Plus size={18} /> Añadir Piscina
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Cargando piscinas...</div>
      ) : (
        <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
          <table className="w-full text-left border-collapse hidden md:table">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-medium">
              <tr>
                <th className="px-6 py-4 text-center w-24">Visible</th>
                <th className="px-6 py-4">Modelo / Forma</th>
                <th className="px-6 py-4">Dimensiones</th>
                <th className="px-6 py-4">Profundidad</th>
                <th className="px-6 py-4">Volumen</th>
                <th className="px-6 py-4 text-right">Precio Vaso</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pools.map(pool => (
                <tr key={pool.id} className="hover:bg-gray-50">
                  {/* 1. Toggle */}
                  <td className="px-6 py-4 text-center">
                    <ToggleSwitch
                      checked={pool.activo}
                      onChange={val => handleToggleStatus(pool, val)}
                      size="sm"
                      disabled={!isAdmin}
                    />
                  </td>
                  {/* 2. Modelo */}
                  <td className="px-6 py-4">
                    <div className="font-bold text-navy">{pool.nombre}</div>
                    <div className="text-xs text-gray-500 capitalize">
                      {pool.forma || 'Rectangular'}
                    </div>
                  </td>
                  {/* 3. Dimensiones */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Ruler size={16} className="text-cyan" />
                      <span>
                        {pool.largo}x{pool.ancho}m
                      </span>
                    </div>
                    {pool.forma === 'L' && (
                      <div className="text-xs text-gray-400 pl-6">
                        + {pool.largo2}x{pool.ancho2}m
                      </div>
                    )}
                  </td>
                  {/* 4. Profundidad */}
                  <td className="px-6 py-4 text-sm">
                    {pool.profundidadMin}m - {pool.profundidadMax}m
                  </td>
                  {/* 5. Volumen */}
                  <td className="px-6 py-4 text-sm font-mono text-blue-600 font-bold">
                    {pool.volumen ? `${pool.volumen} m³` : '-'}
                  </td>
                  {/* 6. Precio (Calculado o Prioritario) */}
                  <td className="px-6 py-4 text-right">{getDisplayPrice(pool)}</td>
                  {/* 7. Acciones */}
                  <td className="px-6 py-4 text-right">
                    {isAdmin && (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingPool(pool);
                            setIsModalOpen(true);
                          }}
                          className="text-blue-600 bg-blue-50 p-2 rounded hover:bg-blue-100"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(pool.id!)}
                          className="text-red-600 bg-red-50 p-2 rounded hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile Cards */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4">
            {pools.map(pool => (
              <div
                key={pool.id}
                className={`border rounded-lg p-4 shadow-sm ${!pool.activo ? 'bg-gray-50 opacity-75' : 'bg-white border-gray-200'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold text-navy text-lg">{pool.nombre}</h3>
                    <p className="text-xs text-gray-500">{pool.forma}</p>
                  </div>
                  <ToggleSwitch
                    checked={pool.activo}
                    onChange={val => handleToggleStatus(pool, val)}
                    size="sm"
                    disabled={!isAdmin}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                  <div>
                    <span className="block text-xs text-gray-400">Dimensiones</span>
                    <b>
                      {pool.largo}x{pool.ancho}m
                    </b>
                  </div>
                  <div>
                    <span className="block text-xs text-gray-400">Volumen</span>
                    <b className="text-blue-600">{pool.volumen} m³</b>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3 border-t">
                  <span className="font-bold text-navy">Precio Vaso:</span>
                  {getDisplayPrice(pool)}
                </div>
                {isAdmin && (
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => {
                        setEditingPool(pool);
                        setIsModalOpen(true);
                      }}
                      className="flex-1 py-2 bg-blue-50 text-blue-700 rounded font-medium"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(pool.id!)}
                      className="flex-1 py-2 bg-red-50 text-red-700 rounded font-medium"
                    >
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {isModalOpen && (
        <PiscinaEstandarForm
          initialData={editingPool}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            loadData();
          }}
        />
      )}
    </div>
  );
};

export default PiscinasAdmin;
