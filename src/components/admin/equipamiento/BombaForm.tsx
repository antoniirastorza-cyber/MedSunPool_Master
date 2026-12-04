import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { FIRESTORE_COLLECTIONS } from '../../../constants/firestore';
import { db } from '../../../services/firebase';
import { ComponenteFiltracion, ProductImage } from '../../../types';

interface Props {
  initialData: ComponenteFiltracion | null;
  onClose: () => void;
  onSuccess: () => void;
}

const SPEC_TEMPLATES: Record<string, Record<string, any>> = {
  Bomba: {
    potencia: '1CV',
    caudal: '15 m3/h',
    voltaje: '230V',
    tipo_motor: 'Monofásico',
    volumen_piscina_maximo: 50,
  },
  Filtro: {
    diametro: '500mm',
    caudal_maximo: '10 m3/h',
    tipo_valvula: 'Lateral',
    material: 'Laminado',
    carga_arena: '100kg',
    volumen_piscina_maximo: 50,
  },
  Skimmer: {
    tipo_boca: 'Standard',
    material: 'ABS',
    color: 'Blanco',
  },
  Cuadro: {
    proteccion: 'IP65',
    transformador: 'No',
    bluetooth: false,
  },
};

const BombaForm: React.FC<Props> = ({ initialData, onClose, onSuccess }) => {
  const [formData, setFormData] = useState<Partial<ComponenteFiltracion>>({
    tipo: 'Bomba',
    nombre: '',
    descripcion: '',
    precio_base: 0,
    activo: true,
    especificaciones: {},
    imagenes: [],
  });

  const [specs, setSpecs] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [imgUrlInput, setImgUrlInput] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      setSpecs(initialData.especificaciones || {});
    } else {
      // Load default specs for 'Bomba' initially
      setSpecs(SPEC_TEMPLATES['Bomba']);
    }
  }, [initialData]);

  // When type changes, load template if it's a new item (or we want to reset)
  const handleTypeChange = (newType: string) => {
    setFormData(prev => ({ ...prev, tipo: newType as any }));
    if (!initialData) {
      setSpecs(SPEC_TEMPLATES[newType] || {});
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const dataToSave = {
        ...formData,
        especificaciones: specs,
        updatedAt: serverTimestamp(),
      };

      if (initialData?.id) {
        const ref = doc(db, FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO, initialData.id);
        // @ts-ignore
        await updateDoc(ref, dataToSave);
      } else {
        // @ts-ignore
        await addDoc(collection(db, FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO), {
          ...dataToSave,
          createdAt: serverTimestamp(),
        });
      }
      onSuccess();
    } catch (error) {
      console.error(error);
      alert('Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  const addImage = () => {
    if (!imgUrlInput) return;
    const newImg: ProductImage = {
      id: Date.now().toString(),
      url: imgUrlInput,
      principal: formData.imagenes?.length === 0,
      tipo: 'url',
    };
    setFormData(prev => ({ ...prev, imagenes: [...(prev.imagenes || []), newImg] }));
    setImgUrlInput('');
  };

  const removeImage = (idx: number) => {
    setFormData(prev => {
      const ag = [...(prev.imagenes || [])];
      ag.splice(idx, 1);
      return { ...prev, imagenes: ag };
    });
  };

  const updateSpec = (key: string, val: any) => {
    setSpecs(prev => ({ ...prev, [key]: val }));
  };

  const addCustomSpec = () => {
    const name = prompt('Nombre del campo (ej. "nivel_sonoro")');
    if (name) {
      setSpecs(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
      <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center shrink-0">
        <h3 className="font-bold">{initialData ? 'Editar Componente' : 'Nuevo Componente'}</h3>
        <button onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSave} className="p-6 overflow-y-auto flex-1">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1">
            <label className="block text-sm font-bold mb-1">Tipo Componente</label>
            <select
              className="w-full p-2 border rounded"
              value={formData.tipo}
              onChange={e => handleTypeChange(e.target.value)}
            >
              <option value="Bomba">Bomba</option>
              <option value="Filtro">Filtro</option>
              <option value="Skimmer">Skimmer</option>
              <option value="Boquilla">Boquilla</option>
              <option value="Cuadro">Cuadro Eléctrico</option>
              <option value="Desagüe">Desagüe</option>
              <option value="Accesorio">Accesorio</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-bold mb-1">Precio Base (€)</label>
            <input
              type="number"
              step="0.01"
              required
              className="w-full p-2 border rounded"
              value={formData.precio_base}
              onChange={e => setFormData({ ...formData, precio_base: parseFloat(e.target.value) })}
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-bold mb-1">Nombre Comercial</label>
            <input
              type="text"
              required
              className="w-full p-2 border rounded"
              value={formData.nombre}
              onChange={e => setFormData({ ...formData, nombre: e.target.value })}
              placeholder="Ej. Bomba Victoria Plus 1CV"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-bold mb-1">Descripción</label>
            <textarea
              className="w-full p-2 border rounded h-20"
              value={formData.descripcion || ''}
              onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
            />
          </div>

          {/* Specs Section */}
          <div className="col-span-2 bg-gray-50 p-4 rounded-lg border">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-sm text-navy">Especificaciones Técnicas</h4>
              <button
                type="button"
                onClick={addCustomSpec}
                className="text-xs text-blue-600 font-bold hover:underline"
              >
                + Campo
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(specs).map(([key, value]) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-500 capitalize mb-1">
                    {key.replace(/_/g, ' ')}
                  </label>
                  <input
                    className="w-full p-2 border rounded text-sm"
                    value={value}
                    onChange={e => updateSpec(key, e.target.value)}
                    // Try to determine if number
                    type={typeof value === 'number' ? 'number' : 'text'}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Images Section */}
          <div className="col-span-2">
            <label className="block text-sm font-bold mb-1">Imágenes</label>
            <div className="flex gap-2 mb-2">
              <input
                className="flex-1 p-2 border rounded text-sm"
                placeholder="URL de imagen..."
                value={imgUrlInput}
                onChange={e => setImgUrlInput(e.target.value)}
              />
              <button
                type="button"
                onClick={addImage}
                className="bg-gray-200 px-3 rounded hover:bg-gray-300"
              >
                <Plus size={16} />
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {formData.imagenes?.map((img, idx) => (
                <div key={idx} className="relative w-20 h-20 border rounded overflow-hidden group">
                  <img src={img.url} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>

      <div className="p-4 border-t flex justify-end gap-2 shrink-0">
        <button onClick={onClose} className="px-4 py-2 rounded hover:bg-gray-100">
          Cancelar
        </button>
        <button
          onClick={handleSave}
          disabled={loading}
          className="bg-navy text-white px-4 py-2 rounded flex items-center gap-2 font-bold shadow-lg shadow-cyan/20"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Save size={18} />} Guardar
        </button>
      </div>
    </div>
  );
};

export default BombaForm;
