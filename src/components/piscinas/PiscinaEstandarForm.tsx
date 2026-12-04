import {
  Calculator,
  Circle,
  Columns,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize,
  MousePointer2,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getConfig } from '../../services/configuracionService';
import { savePiscina } from '../../services/piscinasEstandarService';
import { processImages } from '../../services/productosService';
import { ConfiguracionGeneral, PiscinaEstandar, PoolShapeType } from '../../types';

interface Props {
  initialData?: PiscinaEstandar | null;
  onClose: () => void;
  onSuccess: () => void;
}

const PiscinaEstandarForm: React.FC<Props> = ({ initialData, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'images'>('general');
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);

  const [formData, setFormData] = useState<PiscinaEstandar>({
    nombre: '',
    forma: 'rectangular',
    largo: 8,
    ancho: 4,
    largo2: 0,
    ancho2: 0,
    radio: 0,
    profundidadMin: 1.2,
    profundidadMax: 1.6,
    precioBase: 0,
    precioPrioritario: 0,
    comentariosTecnicos: '',
    activo: true,
    imagenes: [],
    variantesCalidad: [],
    superficie: 0,
    volumen: 0,
    perimetro: 0,
  });

  const [localImages, setLocalImages] = useState<
    {
      file?: File;
      url: string;
      tipo: 'foto' | 'url';
      principal: boolean;
    }[]
  >([]);

  useEffect(() => {
    const loadConfig = async () => {
      const c = await getConfig();
      setConfig(c);
    };
    loadConfig();
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        forma: initialData.forma || 'rectangular',
        largo: Number(initialData.largo) || 0,
        ancho: Number(initialData.ancho) || 0,
        largo2: Number(initialData.largo2) || 0,
        ancho2: Number(initialData.ancho2) || 0,
        precioPrioritario: Number(initialData.precioPrioritario) || 0,
      });
      if (initialData.imagenes) {
        setLocalImages(
          initialData.imagenes.map(img => ({
            url: img.url,
            tipo: img.tipo,
            principal: img.principal,
          }))
        );
      }
    }
  }, [initialData]);

  const metrics = useMemo(() => {
    const L = Number(formData.largo) || 0;
    const W = Number(formData.ancho) || 0;
    const L2 = Number(formData.largo2) || 0;
    const W2 = Number(formData.ancho2) || 0;
    const Dmin = Number(formData.profundidadMin) || 0;
    const Dmax = Number(formData.profundidadMax) || 0;
    const avgDepth = (Dmin + Dmax) / 2;

    let floorArea = 0;
    let perimeter = 0;

    if (formData.forma === 'rectangular') {
      floorArea = L * W;
      perimeter = 2 * (L + W);
    } else if (formData.forma === 'ovalada') {
      floorArea = Math.PI * (L / 2) * (W / 2);
      const a = L / 2;
      const b = W / 2;
      perimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    } else if (formData.forma === 'rinon') {
      floorArea = L * W * 0.85;
      perimeter = 2 * (L + W);
    } else if (formData.forma === 'l_shape' || formData.forma === 'forma_t') {
      floorArea = (L * W) + (L2 * W2);
      perimeter = 2 * (L + W + L2);
    } else if (formData.forma === 'u_shape') {
        floorArea = L * W; // Simplified
        perimeter = 2 * (L + W);
    }

    const volumen = floorArea * avgDepth;
    const wallArea = perimeter * avgDepth;
    const wetSurface = floorArea + wallArea;

    return {
      volume: parseFloat(volumen.toFixed(2)),
      wetSurface: parseFloat(wetSurface.toFixed(2)),
      perimeter: parseFloat(perimeter.toFixed(2)),
      floorArea: parseFloat(floorArea.toFixed(2)),
    };
  }, [formData.largo, formData.ancho, formData.largo2, formData.ancho2, formData.profundidadMin, formData.profundidadMax, formData.forma]);

  const calculatedPrice = useMemo(() => {
    if (!config) return 0;
    return metrics.wetSurface * config.precioBaseM2;
  }, [metrics.wetSurface, config]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value,
    }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      setLocalImages(prev => [
        ...prev,
        { file, url: previewUrl, tipo: 'foto', principal: prev.length === 0 },
      ]);
    }
  };

  const addUrlImage = () => {
    const url = prompt('Ingrese la URL:');
    if (url) setLocalImages(prev => [...prev, { url, tipo: 'url', principal: prev.length === 0 }]);
  };

  const removeImage = (index: number) => {
    setLocalImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const processedImages = await processImages(localImages, 'piscinas');
      await savePiscina({
        ...formData,
        imagenes: processedImages,
        volumen: metrics.volume,
        superficie: metrics.wetSurface,
        precioBase: parseFloat(calculatedPrice.toFixed(2)),
      });
      onSuccess();
    } catch (error) {
      alert('Error al guardar piscina');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="bg-navy text-white p-6 rounded-t-xl flex justify-between items-center">
          <h2 className="text-xl font-bold">
            {initialData ? 'Editar Piscina' : 'Nueva Piscina Estándar'}
          </h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>

        <div className="flex border-b border-gray-200 bg-gray-50">
          <button onClick={() => setActiveTab('general')} className={`px-6 py-3 text-sm font-bold border-b-2 ${activeTab === 'general' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}>Datos del Vaso</button>
          <button onClick={() => setActiveTab('images')} className={`px-6 py-3 text-sm font-bold border-b-2 ${activeTab === 'images' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}>Imágenes</button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <form id="poolForm" onSubmit={handleSubmit}>
            {activeTab === 'general' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-navy mb-1">Nombre Modelo</label>
                  <input required name="nombre" value={formData.nombre} onChange={handleChange} className="w-full p-2 border rounded" placeholder="Ej. Rectangular Clásica 8x4" />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-navy mb-2">Forma del Vaso</label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {(['rectangular', 'ovalada', 'l_shape', 'rinon', 'forma_t', 'u_shape'] as PoolShapeType[]).map(shape => (
                      <button
                        type="button"
                        key={shape}
                        onClick={() => setFormData({ ...formData, forma: shape })}
                        className={`p-3 border rounded flex flex-col items-center justify-center text-[10px] capitalize font-bold transition-colors ${formData.forma === shape ? 'bg-cyan/10 border-cyan text-navy' : 'bg-white hover:bg-gray-50'}`}
                      >
                        {shape === 'rectangular' && <Square size={16} className="mb-1" />}
                        {shape === 'ovalada' && <Circle size={16} className="mb-1" />}
                        {shape === 'l_shape' && <Layers size={16} className="mb-1" />}
                        {shape === 'rinon' && <MousePointer2 size={16} className="mb-1" />}
                        {shape === 'forma_t' && <Columns size={16} className="mb-1 -rotate-90" />}
                        {shape === 'u_shape' && <Maximize size={16} className="mb-1" />}
                        {shape.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div><label className="block text-sm font-bold text-navy mb-1">Largo Principal (m)</label><input required type="number" step="0.1" name="largo" value={formData.largo} onChange={handleChange} className="w-full p-2 border rounded" /></div>
                <div><label className="block text-sm font-bold text-navy mb-1">Ancho Principal (m)</label><input required type="number" step="0.1" name="ancho" value={formData.ancho} onChange={handleChange} className="w-full p-2 border rounded" /></div>

                {(formData.forma === 'l_shape' || formData.forma === 'forma_t' || formData.forma === 'u_shape') && (
                  <>
                    <div><label className="block text-sm font-bold text-navy mb-1">Largo Extensión (m)</label><input type="number" step="0.1" name="largo2" value={formData.largo2} onChange={handleChange} className="w-full p-2 border rounded" /></div>
                    <div><label className="block text-sm font-bold text-navy mb-1">Ancho Extensión (m)</label><input type="number" step="0.1" name="ancho2" value={formData.ancho2} onChange={handleChange} className="w-full p-2 border rounded" /></div>
                  </>
                )}

                <div><label className="block text-sm font-bold text-navy mb-1">Profundidad Mín (m)</label><input required type="number" step="0.1" name="profundidadMin" value={formData.profundidadMin} onChange={handleChange} className="w-full p-2 border rounded" /></div>
                <div><label className="block text-sm font-bold text-navy mb-1">Profundidad Máx (m)</label><input required type="number" step="0.1" name="profundidadMax" value={formData.profundidadMax} onChange={handleChange} className="w-full p-2 border rounded" /></div>

                <div className="md:col-span-2 bg-blue-50 p-4 rounded-lg border border-blue-100 grid grid-cols-3 gap-4 text-center">
                  <div><span className="block text-[10px] text-gray-500 font-bold uppercase">Volumen</span><span className="text-lg font-bold text-navy">{metrics.volume.toFixed(2)} m³</span></div>
                  <div><span className="block text-[10px] text-gray-500 font-bold uppercase">Sup. Húmeda</span><span className="text-lg font-bold text-navy">{metrics.wetSurface.toFixed(2)} m²</span></div>
                  <div><span className="block text-[10px] text-gray-500 font-bold uppercase">Precio Est.</span><span className="text-lg font-bold text-cyan">{calculatedPrice.toLocaleString()} €</span></div>
                </div>

                <div className="md:col-span-2 bg-orange-50 p-4 rounded-lg border border-orange-100">
                  <label className="text-sm font-bold text-orange-800 flex items-center gap-2 mb-2"><Calculator size={16} /> Precio Prioritario (Opcional)</label>
                  <input type="number" step="0.01" name="precioPrioritario" value={formData.precioPrioritario} onChange={handleChange} className="w-full p-2 border border-orange-300 rounded bg-white focus:border-orange-500" placeholder="0.00" />
                </div>

                <div className="flex items-center mt-2 md:col-span-2"><input type="checkbox" checked={formData.activo} onChange={e => setFormData(prev => ({ ...prev, activo: e.target.checked }))} className="w-5 h-5 text-navy rounded" /><label className="ml-2 font-bold text-gray-700">Piscina Visible / Activa</label></div>
                <div className="md:col-span-2"><label className="block text-sm font-bold text-gray-600 mb-1">Comentarios Técnicos</label><textarea name="comentariosTecnicos" value={formData.comentariosTecnicos} onChange={handleChange} rows={2} className="w-full p-2 border rounded" placeholder="Especificaciones..." /></div>
              </div>
            )}

            {activeTab === 'images' && (
              <div>
                <div className="flex gap-4 mb-4"><label className="bg-navy text-white px-4 py-2 rounded cursor-pointer flex items-center gap-2"><Upload size={16} /> Subir <input type="file" className="hidden" onChange={handleFileSelect} /></label><button type="button" onClick={addUrlImage} className="bg-white border border-navy text-navy px-4 py-2 rounded flex items-center gap-2"><ImageIcon size={16} /> URL</button></div>
                <div className="grid grid-cols-3 gap-4">{localImages.map((img, idx) => (<div key={idx} className="relative aspect-video border rounded overflow-hidden group"><img src={img.url} className="w-full h-full object-cover" /><button type="button" onClick={() => removeImage(idx)} className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={14} /></button></div>))}</div>
              </div>
            )}
          </form>
        </div>

        <div className="bg-gray-50 p-6 border-t rounded-b-xl flex justify-end gap-3"><button onClick={onClose} className="px-6 py-2 rounded text-gray-600 font-medium hover:bg-gray-200">Cancelar</button><button form="poolForm" type="submit" disabled={loading} className="px-6 py-2 rounded bg-navy text-white font-medium flex items-center gap-2">{loading && <Loader2 className="animate-spin" size={16} />} Guardar</button></div>
      </div>
    </div>
  );
};

export default PiscinaEstandarForm;
