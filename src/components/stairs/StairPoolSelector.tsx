import { Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getPiscinas } from '../../services/piscinasEstandarService';
import {
  PoolDimensions as GlobalPoolDimensions,
  PiscinaEstandar,
  PoolShapeType,
} from '../../types';
import { PoolDimensions as StairPoolDimensions } from '../../types/stairs';
import PoolGeometryForm from '../piscinas/PoolGeometryForm';

interface StairPoolSelectorProps {
  onSelect: (dims: StairPoolDimensions, poolName: string) => void;
  selectedPoolName?: string;
}

const StairPoolSelector: React.FC<StairPoolSelectorProps> = ({ onSelect, selectedPoolName }) => {
  const [pools, setPools] = useState<PiscinaEstandar[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Use GlobalPoolDimensions for the form state to match PoolGeometryForm
  const [customDims, setCustomDims] = useState<GlobalPoolDimensions>({
    largo: 8,
    ancho: 4,
    profundidadMin: 1.4,
    profundidadMax: 1.4,
    tipoFondo: 'plano',
    // We treat 'shape' in global types as optional or we assert it if needed,
    // but PoolGeometryForm usually handles 'forma' or implicit shape.
    // Wait, GlobalPoolDimensions doesn't have 'shape' or 'forma'?
    // Looking at types.ts: PoolDimensions has largo, ancho, depth props...
    // Actually, checking types.ts content:
    // export interface PoolDimensions { largo, ancho, largo2?, ancho2?, radio?, profundidadMin, profundidadMax, tipoFondo }
    // It does NOT have 'forma'. 'forma' is on PiscinaPersonalizadaPayload or PiscinaEstandar.
    // PoolGeometryForm takes 'shape' as a separate prop.
    // So customDims is fine as GlobalPoolDimensions.
  });

  // We need a separate state for shape since it's not in GlobalPoolDimensions
  const [customShape, setCustomShape] = useState<PoolShapeType>('rectangular');

  const [mode, setMode] = useState<'standard' | 'custom'>('standard');

  useEffect(() => {
    const loadPools = async () => {
      try {
        const data = await getPiscinas(false);
        const activePools = data.filter(p => p.activo);
        setPools(activePools);
      } catch (error) {
        console.error('Error loading pools', error);
      } finally {
        setLoading(false);
      }
    };
    loadPools();
  }, []);

  // Helper to safely map database pool shapes to our strict StairPoolDimensions type
  const mapPoolShape = (shape?: string): 'rectangular' | 'custom' => {
    if (shape === 'rectangular') return 'rectangular';
    return 'custom';
  };

  const handleSelectStandard = (pool: PiscinaEstandar) => {
    const depth = pool.profundidadMin || 1.4;

    onSelect(
      {
        length: pool.largo,
        width: pool.ancho,
        depth: depth,
        shape: mapPoolShape(pool.forma),
      },
      pool.nombre
    );
  };

  const handleApplyCustom = () => {
    // Map GlobalPoolDimensions (Spanish) to StairPoolDimensions (English)
    const stairDims: StairPoolDimensions = {
      length: customDims.largo,
      width: customDims.ancho,
      depth: customDims.profundidadMin, // Use min depth as ref
      shape: mapPoolShape(customShape),
    };
    onSelect(stairDims, 'Piscina Personalizada');
  };

  const filteredPools = pools.filter(p =>
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white p-6 rounded-xl shadow-soft mb-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-navy">1. Seleccionar Piscina</h2>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setMode('standard')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${
              mode === 'standard' ? 'bg-white shadow text-navy' : 'text-gray-500 hover:text-navy'
            }`}
          >
            Estándar
          </button>
          <button
            onClick={() => setMode('custom')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${
              mode === 'custom' ? 'bg-white shadow text-navy' : 'text-gray-500 hover:text-navy'
            }`}
          >
            Personalizada
          </button>
        </div>
      </div>

      {mode === 'standard' ? (
        <>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar modelo..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
            />
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-400">Cargando piscinas...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredPools.map(pool => (
                <button
                  key={pool.id}
                  onClick={() => handleSelectStandard(pool)}
                  className={`p-4 border-2 rounded-xl text-left transition-all hover:border-cyan/50 ${
                    selectedPoolName === pool.nombre
                      ? 'border-cyan bg-cyan/5 ring-1 ring-cyan'
                      : 'border-gray-100'
                  }`}
                >
                  <div className="font-bold text-navy">{pool.nombre}</div>
                  <div className="text-sm text-gray-500 mt-1">
                    {pool.largo}x{pool.ancho}m
                  </div>
                  <div className="text-xs text-gray-400 mt-2 flex gap-2">
                    <span className="bg-gray-100 px-2 py-1 rounded">
                      Prof: {pool.profundidadMin}-{pool.profundidadMax}m
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Modo Personalizada: Usar la Calculadora Completa (Componente Geometría) */
        <div className="animate-fadeIn">
          <PoolGeometryForm
            shape={customShape}
            setShape={s => setCustomShape(s)}
            dims={customDims}
            setDims={d => setCustomDims(d)}
            showVisualizer={true}
          />

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleApplyCustom}
              className="bg-navy text-white px-8 py-3 rounded-xl font-bold hover:bg-navy/90 transition-all flex items-center gap-2 shadow-lg hover:shadow-xl"
            >
              Usar esta Piscina
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StairPoolSelector;

/*
NOTA DE RESOLUCIÓN (TS2322 - PoolShapeType):
-------------------------------------------------------------------------
Se ha implementado la función `mapPoolShape` para convertir de forma segura
el tipo `PoolShapeType` (que puede ser 'L', 'rinon', etc.) al tipo estricto
`'rectangular' | 'custom'` requerido por `PoolDimensions`.

Cambio realizado:
- Se añadió/verificó `mapPoolShape` que mapea 'rectangular' -> 'rectangular' y el resto -> 'custom'.
- Se aplicó este mapeo en `handleSelectStandard`: `shape: mapPoolShape(pool.forma)`.

Esto asegura que TypeScript no lance errores al asignar formas complejas a la configuración de escalera.
*/
