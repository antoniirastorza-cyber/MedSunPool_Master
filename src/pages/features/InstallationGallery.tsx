import {
  Edit,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { deleteGaleria, getGalerias, saveGaleria } from '../../services/galeriaService';
import { processImages } from '../../services/productosService';
import { GaleriaInstalacion, ImagenInstalacion, UserRole } from '../../types';

const InstallationGallery: React.FC = () => {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;

  const [galleries, setGalleries] = useState<GaleriaInstalacion[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('Piscinas');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentGallery, setCurrentGallery] = useState<Partial<GaleriaInstalacion>>({});
  const [localImages, setLocalImages] = useState<{ file?: File; url: string; tags: string[] }[]>(
    []
  );

  // DnD State
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  useEffect(() => {
    fetchGalleries();
  }, []);

  const fetchGalleries = async () => {
    setLoading(true);
    try {
      const data = await getGalerias(!isAdmin);
      setGalleries(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'Piscinas',
    'Salas Técnicas',
    'Cubiertas',
    'Recubrimientos',
    'Coronaciones',
    'Iluminación',
    'Extras',
  ];

  const filteredGalleries = galleries.filter(g => {
    const matchCat = g.categoria === activeCategory;
    // If searching, check tags/titles of images inside
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const hasMatchingImage = g.imagenes.some(
        img =>
          img.tags.some(t => t.toLowerCase().includes(query)) ||
          img.titulo?.toLowerCase().includes(query) ||
          img.comentarios?.toLowerCase().includes(query)
      );
      return matchCat && (g.titulo.toLowerCase().includes(query) || hasMatchingImage);
    }
    return matchCat;
  });

  // --- Admin Actions ---

  const handleAddGallery = () => {
    setCurrentGallery({
      categoria: activeCategory,
      titulo: '',
      visible: true,
      orden: 0,
      imagenes: [],
    });
    setLocalImages([]);
    setIsModalOpen(true);
  };

  const handleEditGallery = (g: GaleriaInstalacion) => {
    setCurrentGallery({ ...g });
    setLocalImages([]);
    setIsModalOpen(true);
  };

  const handleDeleteGallery = async (id: string) => {
    if (window.confirm('¿Eliminar galería completa?')) {
      // Optimistic Update
      setGalleries(prev => prev.filter(g => g.id !== id));

      try {
        await deleteGaleria(id);
      } catch (e) {
        alert('Error eliminando.');
        fetchGalleries(); // Revert
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map((file: any) => ({
        file: file as File,
        url: URL.createObjectURL(file),
        tags: [],
      }));
      setLocalImages(prev => [...prev, ...newFiles]);
    }
  };

  const handleSave = async () => {
    try {
      // 1. Upload new images to 'galeria' folder
      const processedNewImages = await processImages(
        localImages.map(l => ({ ...l, tipo: 'foto', principal: false })),
        'galeria'
      );

      // 2. Map to ImagenInstalacion structure
      const newGalleryImages: ImagenInstalacion[] = processedNewImages.map((img, idx) => ({
        id: img.id,
        url: img.url,
        visible: true,
        orden: (currentGallery.imagenes?.length || 0) + idx,
        tags: localImages[idx].tags || [],
        titulo: '',
        comentarios: '',
      }));

      // 3. Combine with existing (which might have been reordered/edited in state)
      const finalImages = [...(currentGallery.imagenes || []), ...newGalleryImages];

      // 4. Save
      // @ts-expect-error - Partial Galeria type mismatch
      await saveGaleria({ ...currentGallery, imagenes: finalImages });
      setIsModalOpen(false);
      fetchGalleries();
    } catch (e) {
      alert('Error guardando galería');
    }
  };

  // --- Image Editing in Modal ---

  const updateImageMeta = (idx: number, field: keyof ImagenInstalacion, value: any) => {
    const imgs = [...(currentGallery.imagenes || [])];
    imgs[idx] = { ...imgs[idx], [field]: value };
    setCurrentGallery({ ...currentGallery, imagenes: imgs });
  };

  const removeExistingImage = (idx: number) => {
    const imgs = [...(currentGallery.imagenes || [])];
    imgs.splice(idx, 1);
    setCurrentGallery({ ...currentGallery, imagenes: imgs });
  };

  // --- Drag and Drop Logic ---

  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === dropIndex) return;

    const imgs = [...(currentGallery.imagenes || [])];
    const draggedItem = imgs[draggedIdx];

    imgs.splice(draggedIdx, 1);
    imgs.splice(dropIndex, 0, draggedItem);

    // Re-assign order numbers
    imgs.forEach((img, i) => (img.orden = i));

    setCurrentGallery({ ...currentGallery, imagenes: imgs });
    setDraggedIdx(null);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <ImageIcon className="text-cyan" /> Galería de Instalaciones
          </h1>
          <p className="text-sm text-gray-500">Inspiración y referencias de obras realizadas.</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleAddGallery}
            className="bg-navy text-white px-4 py-2 rounded hover:bg-[#152e4d] flex items-center gap-2"
          >
            <Plus size={18} /> Nueva Sección
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center border border-gray-100">
        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto scrollbar-hide">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${activeCategory === cat ? 'bg-cyan text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex-1 w-full"></div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por tags, título..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 focus:border-cyan text-sm"
          />
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="space-y-8">
        {loading && <div className="text-center py-10">Cargando imágenes...</div>}

        {!loading && filteredGalleries.length === 0 && (
          <div className="text-center py-20 text-gray-400 border-2 border-dashed rounded-xl bg-gray-50/50">
            <ImageIcon size={48} className="mx-auto mb-2 opacity-50" />
            <p>No se encontraron resultados en {activeCategory}.</p>
          </div>
        )}

        {filteredGalleries.map(gallery => (
          <div
            key={gallery.id}
            className="bg-white p-6 rounded-xl shadow-soft border border-gray-100"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-bold text-navy">{gallery.titulo}</h3>
                <div className="flex gap-2 mt-1">
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded border">
                    {gallery.categoria}
                  </span>
                  {!gallery.visible && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded font-bold">
                      Oculto
                    </span>
                  )}
                </div>
              </div>
              {isAdmin && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditGallery(gallery)}
                    className="p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteGallery(gallery.id!)}
                    className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {gallery.imagenes
                .filter(img => isAdmin || img.visible)
                .map(img => (
                  <div
                    key={img.id}
                    className="relative group rounded-lg overflow-hidden aspect-[4/3] border border-gray-100 shadow-sm bg-gray-50 cursor-zoom-in"
                  >
                    <img
                      src={img.url}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Info Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                      <h4 className="text-white font-bold text-sm">{img.titulo || 'Sin título'}</h4>
                      {img.comentarios && (
                        <p className="text-white/80 text-xs line-clamp-2">{img.comentarios}</p>
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {img.tags.map(t => (
                          <span
                            key={t}
                            className="text-[10px] bg-cyan text-white px-1.5 py-0.5 rounded"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Status Badge */}
                    {!img.visible && isAdmin && (
                      <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                        Oculto
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-5xl rounded-xl shadow-2xl flex flex-col max-h-[95vh]">
            {/* Modal Header */}
            <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center shrink-0">
              <h3 className="font-bold flex items-center gap-2">
                <ImageIcon size={18} /> {currentGallery.id ? 'Editar Galería' : 'Nueva Galería'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="hover:bg-white/10 p-1 rounded"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {/* Gallery Settings */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6">
                <h4 className="text-navy font-bold mb-3 text-sm uppercase">
                  Configuración General
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block font-bold text-xs text-gray-500 mb-1">
                      Título Sección
                    </label>
                    <input
                      value={currentGallery.titulo}
                      onChange={e =>
                        setCurrentGallery({ ...currentGallery, titulo: e.target.value })
                      }
                      className="w-full p-2 border rounded focus:border-cyan"
                      placeholder="Ej. Piscina Infinity Moraira"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-xs text-gray-500 mb-1">Categoría</label>
                    <select
                      value={currentGallery.categoria}
                      onChange={e =>
                        setCurrentGallery({ ...currentGallery, categoria: e.target.value })
                      }
                      className="w-full p-2 border rounded focus:border-cyan"
                    >
                      {categories.map(c => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center mt-2">
                    <label className="flex items-center cursor-pointer">
                      <div
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors ${currentGallery.visible ? 'bg-green-500' : 'bg-gray-300'}`}
                        onClick={() =>
                          setCurrentGallery({ ...currentGallery, visible: !currentGallery.visible })
                        }
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${currentGallery.visible ? 'translate-x-5' : ''}`}
                        ></div>
                      </div>
                      <span className="ml-2 font-bold text-sm text-gray-700">Galería Visible</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Images Management */}
              <div className="mb-6">
                <h4 className="font-bold text-navy mb-3 border-b pb-2 flex justify-between items-center">
                  <span>Imágenes ({currentGallery.imagenes?.length || 0})</span>
                  <span className="text-xs text-gray-400 font-normal">Arrastra para reordenar</span>
                </h4>

                <div className="space-y-2">
                  {currentGallery.imagenes?.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      draggable
                      onDragStart={e => onDragStart(e, idx)}
                      onDragOver={e => onDragOver(e, idx)}
                      onDrop={e => onDrop(e, idx)}
                      className={`flex gap-4 p-3 border rounded-lg bg-white items-start group transition-all ${draggedIdx === idx ? 'opacity-50 border-dashed border-navy' : 'hover:border-cyan'}`}
                    >
                      <div className="cursor-move text-gray-300 hover:text-navy pt-8">
                        <GripVertical size={20} />
                      </div>

                      <div className="w-24 h-24 shrink-0 bg-gray-100 rounded overflow-hidden border">
                        <img src={img.url} className="w-full h-full object-cover" />
                      </div>

                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase">
                            Título
                          </label>
                          <input
                            value={img.titulo || ''}
                            onChange={e => updateImageMeta(idx, 'titulo', e.target.value)}
                            className="w-full p-1.5 border rounded text-sm"
                            placeholder="Título imagen"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase">
                            Tags (separar comas)
                          </label>
                          <input
                            value={img.tags.join(', ')}
                            onChange={e =>
                              updateImageMeta(
                                idx,
                                'tags',
                                e.target.value.split(',').map(t => t.trim())
                              )
                            }
                            className="w-full p-1.5 border rounded text-sm"
                            placeholder="moderna, azul, noche"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase">
                            Comentarios
                          </label>
                          <input
                            value={img.comentarios || ''}
                            onChange={e => updateImageMeta(idx, 'comentarios', e.target.value)}
                            className="w-full p-1.5 border rounded text-sm"
                            placeholder="Descripción técnica..."
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          onClick={() => updateImageMeta(idx, 'visible', !img.visible)}
                          className={`p-1.5 rounded ${img.visible ? 'text-green-500 bg-green-50' : 'text-gray-400 bg-gray-100'}`}
                          title="Visibilidad"
                        >
                          {img.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                        </button>
                        <button
                          onClick={() => removeExistingImage(idx)}
                          className="p-1.5 rounded text-red-500 hover:bg-red-50"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Images */}
              <div className="bg-cyan/5 p-4 rounded-lg border border-cyan/20">
                <h4 className="font-bold text-navy mb-3 text-sm uppercase">
                  Subir Nuevas Imágenes
                </h4>
                <div className="flex flex-wrap gap-4">
                  <label className="w-24 h-24 border-2 border-dashed border-cyan bg-white rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-cyan/5 transition-colors">
                    <Upload className="text-cyan mb-1" />
                    <span className="text-xs text-cyan font-bold">Seleccionar</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </label>
                  {localImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="w-24 h-24 relative border rounded overflow-hidden group"
                    >
                      <img src={img.url} className="w-full h-full object-cover" />
                      <button
                        onClick={() => setLocalImages(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0 right-0 bg-red-500 text-white p-0.5 rounded-bl"
                      >
                        <X size={12} />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-black/50 p-1">
                        <p className="text-[10px] text-white text-center truncate">Nueva</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-2 rounded-b-xl shrink-0">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded hover:bg-gray-200 text-gray-600 font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="bg-navy text-white px-6 py-2 rounded font-bold flex items-center gap-2 hover:bg-[#152e4d] shadow"
              >
                <Save size={18} /> Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstallationGallery;
