import { Droplets, Eye, Loader2, ShoppingCart, X } from 'lucide-react';
import React, { useState } from 'react';
import { useFiltrationGroups } from '../../hooks/useFiltrationGroups';
import { UnifiedCatalogItem } from '../../types';

interface Props {
  catalog: UnifiedCatalogItem[]; // Pasamos el catálogo completo para resolver nombres de componentes
}

const FiltrationGroupTable: React.FC<Props> = ({ catalog }) => {
  const { groups, loading, error } = useFiltrationGroups();
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);

  // Helper para encontrar el nombre real del producto usando su ID
  const getComponentName = (id: string) => {
    const item = catalog.find(p => p.id === id);
    return item ? item.nombre : id; // Si no encuentra, muestra el ID
  };

  if (loading)
    return (
      <div className="p-8 text-center">
        <Loader2 className="animate-spin mx-auto text-navy" /> Cargando grupos...
      </div>
    );
  if (error) return <div className="p-4 bg-red-50 text-red-600 rounded">Error: {error}</div>;
  if (groups.length === 0)
    return (
      <div className="p-8 text-center text-gray-500">
        No se encontraron grupos de filtración activos.
      </div>
    );

  return (
    <>
      {/* TABLA PRINCIPAL */}
      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-navy flex items-center gap-2">
            <Droplets className="text-cyan" size={20} /> Catálogo de Grupos
          </h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-navy text-white uppercase text-xs font-bold">
            <tr>
              <th className="px-6 py-4">Referencia</th>
              <th className="px-6 py-4">Nombre</th>
              <th className="px-6 py-4">Rango Volumen</th>
              <th className="px-6 py-4 text-right">Precio Base</th>
              <th className="px-6 py-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {groups.map(group => (
              <tr key={group.id} className="hover:bg-blue-50 transition-colors">
                <td className="px-6 py-4 font-mono text-gray-600 font-bold">{group.numero}</td>
                <td className="px-6 py-4 font-bold text-navy">{group.nombre}</td>
                <td className="px-6 py-4">
                  <span className="bg-cyan/10 text-cyan px-2 py-1 rounded text-xs font-bold">
                    {group.volumenMin} - {group.volumenMax} m³
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-mono font-bold text-green-700">
                  {group.precio.toLocaleString()} €
                </td>
                <td className="px-6 py-4 text-center">
                  <button
                    onClick={() => setSelectedGroup(group)}
                    className="bg-navy text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-[#152e4d] flex items-center gap-2 mx-auto"
                  >
                    <Eye size={14} /> Ver Detalles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL DE DETALLES */}
      {selectedGroup && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[90vh] animate-fadeIn">
            {/* Modal Header */}
            <div className="bg-navy text-white p-6 rounded-t-xl flex justify-between items-start">
              <div>
                <span className="text-cyan font-mono text-xs font-bold uppercase tracking-wider">
                  {selectedGroup.referencia || selectedGroup.numero}
                </span>
                <h2 className="text-2xl font-bold mt-1">{selectedGroup.nombre}</h2>
                <p className="text-white/80 text-sm mt-1">
                  Para piscinas entre {selectedGroup.volumenMin} y {selectedGroup.volumenMax} m³
                </p>
              </div>
              <button
                onClick={() => setSelectedGroup(null)}
                className="hover:bg-white/10 p-2 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto bg-gray-50 flex-1">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
                <h4 className="font-bold text-navy mb-4 border-b pb-2">Componentes Incluidos</h4>
                <div className="space-y-3">
                  {selectedGroup.componentes?.map((comp: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center gap-4 text-sm p-2 hover:bg-gray-50 rounded"
                    >
                      <span className="bg-blue-100 text-blue-800 font-bold w-8 h-8 flex items-center justify-center rounded-full shrink-0">
                        {comp.cantidad}x
                      </span>
                      <div className="flex-1">
                        <span className="block font-bold text-gray-800">{comp.tipo}</span>
                        <span className="text-gray-500 text-xs uppercase tracking-wide">
                          {getComponentName(comp.componente_id || comp.productoId)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end items-center gap-2 text-right">
                <span className="text-sm text-gray-500">Precio del Kit:</span>
                <span className="text-3xl font-bold text-navy">
                  {selectedGroup.precio.toLocaleString()}€
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-white rounded-b-xl flex justify-end gap-3">
              <button
                onClick={() => setSelectedGroup(null)}
                className="px-6 py-3 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50"
              >
                Cerrar
              </button>
              <button
                className="px-6 py-3 rounded-lg bg-cyan text-white font-bold hover:bg-[#138496] flex items-center gap-2 shadow-lg shadow-cyan/20"
                onClick={() => alert('Función para añadir al presupuesto')}
              >
                <ShoppingCart size={18} /> Agregar al Presupuesto
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FiltrationGroupTable;
