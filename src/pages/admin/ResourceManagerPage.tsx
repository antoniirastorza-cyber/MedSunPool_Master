import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Eye,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getConfig } from '../../services/configuracionService';
import { generateManualPDF } from '../../services/pdfService';
import {
  deleteCatalog,
  deleteManual,
  getCatalogs,
  getManuals,
  saveCatalog,
  saveManual,
  uploadPDF,
} from '../../services/recursosService';
import { Manual, ManualSection, UserRole } from '../../types';

const ResourceManagerPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'manuals' | 'catalogs'>('manuals');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isManualEditorOpen, setIsManualEditorOpen] = useState(false);

  // Catalog Form
  const [catalogForm, setCatalogForm] = useState<any>({});
  const [file, setFile] = useState<File | null>(null);

  // Manual Editor State
  const [manualForm, setManualForm] = useState<Partial<Manual>>({
    titulo: '',
    categoria: 'Mantenimiento',
    activo: true,
    secciones: [],
  });

  useEffect(() => {
    const loadItems = async () => {
      setLoading(true);
      if (activeTab === 'manuals') setItems(await getManuals());
      else setItems(await getCatalogs());
      setLoading(false);
    };
    loadItems();
  }, [activeTab]);

  const loadItems = async () => {
    setLoading(true);
    if (activeTab === 'manuals') setItems(await getManuals());
    else setItems(await getCatalogs());
    setLoading(false);
  };

  const handleAddNew = () => {
    if (activeTab === 'manuals') {
      setManualForm({ titulo: '', categoria: 'Mantenimiento', activo: true, secciones: [] });
      setIsManualEditorOpen(true);
    } else {
      setCatalogForm({ titulo: '', fabricante: '', visibleParaClientes: true });
      setFile(null);
      setIsModalOpen(true);
    }
  };

  const handleEditManual = (m: Manual) => {
    setManualForm({ ...m, secciones: m.secciones || [] });
    setIsManualEditorOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar recurso?')) return;
    if (activeTab === 'manuals') await deleteManual(id);
    else await deleteCatalog(id);
    loadItems();
  };

  // --- Catalog Logic ---
  const handleSaveCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let url = catalogForm.url;
      if (file) {
        url = await uploadPDF(file, 'catalogs');
      }
      const data = { ...catalogForm, url };
      await saveCatalog(data);
      setIsModalOpen(false);
      loadItems();
    } catch (e) {
      alert('Error guardando');
    }
  };

  // --- Manual Editor Logic ---
  const addSection = () => {
    const newSection: ManualSection = {
      id: Date.now().toString(),
      titulo: '',
      contenido: '',
      tipo: 'texto',
      orden: manualForm.secciones?.length || 0,
    };
    setManualForm(prev => ({
      ...prev,
      secciones: [...(prev.secciones || []), newSection],
    }));
  };

  const updateSection = (index: number, field: keyof ManualSection, value: any) => {
    const sections = [...(manualForm.secciones || [])];
    sections[index] = { ...sections[index], [field]: value };
    setManualForm(prev => ({ ...prev, secciones: sections }));
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const sections = [...(manualForm.secciones || [])];
    if (direction === 'up' && index > 0) {
      [sections[index], sections[index - 1]] = [sections[index - 1], sections[index]];
    } else if (direction === 'down' && index < sections.length - 1) {
      [sections[index], sections[index + 1]] = [sections[index + 1], sections[index]];
    }
    // Re-assign orders
    sections.forEach((s, i) => (s.orden = i));
    setManualForm(prev => ({ ...prev, secciones: sections }));
  };

  const removeSection = (index: number) => {
    const sections = [...(manualForm.secciones || [])];
    sections.splice(index, 1);
    setManualForm(prev => ({ ...prev, secciones: sections }));
  };

  const handleSaveManual = async () => {
    if (!manualForm.titulo) return alert('Falta título');
    try {
      // @ts-expect-error - Partial Manual type mismatch
      await saveManual(manualForm);
      setIsManualEditorOpen(false);
      loadItems();
    } catch (e) {
      alert('Error guardando manual');
    }
  };

  const handlePreviewPDF = async () => {
    // Obtener configuración real para previsualización
    const config = await getConfig();
    // @ts-expect-error - Partial Manual type mismatch
    generateManualPDF(manualForm, config);
  };

  if (currentUser?.role !== UserRole.ADMIN)
    return <div className="p-10 text-center">Acceso denegado.</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
          <BookOpen className="text-cyan" /> Gestión de Recursos
        </h1>
        <div className="flex bg-white rounded p-1 shadow">
          <button
            onClick={() => setActiveTab('manuals')}
            className={`px-4 py-2 rounded text-sm font-bold ${activeTab === 'manuals' ? 'bg-navy text-white' : 'text-gray-500'}`}
          >
            Manuales
          </button>
          <button
            onClick={() => setActiveTab('catalogs')}
            className={`px-4 py-2 rounded text-sm font-bold ${activeTab === 'catalogs' ? 'bg-navy text-white' : 'text-gray-500'}`}
          >
            Catálogos
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[12px] shadow-soft p-6">
        <div className="flex justify-end mb-4">
          <button
            onClick={handleAddNew}
            className="bg-cyan text-white px-4 py-2 rounded flex items-center gap-2 font-bold hover:bg-[#138496]"
          >
            <Plus size={18} /> Añadir {activeTab === 'manuals' ? 'Manual' : 'Catálogo'}
          </button>
        </div>

        {loading ? (
          <div className="text-center py-10">Cargando...</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase">
              <tr>
                <th className="p-4">Título</th>
                <th className="p-4">{activeTab === 'manuals' ? 'Categoría' : 'Fabricante'}</th>
                <th className="p-4 text-center">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((item: any) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-4 font-bold text-navy flex items-center gap-2">
                    <FileText size={16} />
                    {item.titulo}
                    {activeTab === 'manuals' && item.secciones && (
                      <span className="text-[10px] bg-gray-100 px-2 rounded-full">
                        {item.secciones.length} secc.
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    {activeTab === 'manuals' ? item.categoria : item.fabricante}
                  </td>
                  <td className="p-4 text-center">
                    {item.activo || item.visibleParaClientes ? (
                      <span className="text-green-500 font-bold text-xs">VISIBLE</span>
                    ) : (
                      <span className="text-red-400 text-xs">OCULTO</span>
                    )}
                  </td>
                  <td className="p-4 text-right flex justify-end gap-2">
                    {activeTab === 'manuals' ? (
                      <button
                        onClick={() => handleEditManual(item)}
                        className="p-2 text-blue-500 hover:bg-blue-50 rounded"
                      >
                        <Eye size={16} />
                      </button>
                    ) : (
                      item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          className="p-2 text-blue-500 hover:bg-blue-50 rounded"
                          rel="noreferrer"
                        >
                          <Eye size={16} />
                        </a>
                      )
                    )}
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* CATALOG MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl p-6">
            <div className="flex justify-between mb-4">
              <h3 className="font-bold text-navy">Nuevo Catálogo</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveCatalog} className="space-y-4">
              <input
                required
                placeholder="Título"
                value={catalogForm.titulo}
                onChange={e => setCatalogForm({ ...catalogForm, titulo: e.target.value })}
                className="w-full p-2 border rounded"
              />
              <input
                required
                placeholder="Fabricante"
                value={catalogForm.fabricante}
                onChange={e => setCatalogForm({ ...catalogForm, fabricante: e.target.value })}
                className="w-full p-2 border rounded"
              />
              <div className="border-2 border-dashed p-4 text-center rounded">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                  className="mb-2"
                />
                <p className="text-xs text-gray-400">Solo PDF</p>
              </div>
              <button
                type="submit"
                className="w-full bg-navy text-white py-2 rounded font-bold flex justify-center items-center gap-2"
              >
                <Save size={18} /> Guardar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MANUAL EDITOR FULL SCREEN MODAL */}
      {isManualEditorOpen && (
        <div className="fixed inset-0 bg-gray-100 z-50 flex flex-col animate-fadeIn">
          <div className="bg-navy text-white p-4 flex justify-between items-center shadow-md">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BookOpen /> Editor de Manuales
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handlePreviewPDF}
                className="bg-cyan text-white px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-[#138496]"
              >
                <Eye size={18} /> Previsualizar PDF
              </button>
              <button
                onClick={handleSaveManual}
                className="bg-green-600 text-white px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-green-700"
              >
                <Save size={18} /> Guardar Manual
              </button>
              <button
                onClick={() => setIsManualEditorOpen(false)}
                className="bg-white/10 p-2 rounded hover:bg-white/20"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Left: Settings */}
            <div className="w-80 bg-white border-r border-gray-200 p-6 overflow-y-auto">
              <h3 className="font-bold text-navy mb-4">Configuración</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">
                    Título del Manual
                  </label>
                  <input
                    value={manualForm.titulo}
                    onChange={e => setManualForm({ ...manualForm, titulo: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Categoría</label>
                  <select
                    value={manualForm.categoria}
                    onChange={e => setManualForm({ ...manualForm, categoria: e.target.value })}
                    className="w-full p-2 border rounded"
                  >
                    <option>Puesta en Marcha</option>
                    <option>Filtración</option>
                    <option>Química</option>
                    <option>Limpieza</option>
                    <option>Mantenimiento</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={manualForm.activo}
                    onChange={e => setManualForm({ ...manualForm, activo: e.target.checked })}
                  />
                  <label>Activo</label>
                </div>
              </div>
            </div>

            {/* Center: Sections */}
            <div className="flex-1 p-8 overflow-y-auto bg-gray-50">
              <div className="max-w-3xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold text-navy">Contenido del Manual</h3>
                  <button
                    onClick={addSection}
                    className="bg-navy text-white px-4 py-2 rounded flex items-center gap-2 shadow hover:bg-[#152e4d]"
                  >
                    <Plus size={16} /> Nueva Sección
                  </button>
                </div>

                <div className="space-y-6">
                  {manualForm.secciones?.map((section, index) => (
                    <div
                      key={index}
                      className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 relative group"
                    >
                      {/* Controls */}
                      <div className="absolute right-4 top-4 flex gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => moveSection(index, 'up')}
                          disabled={index === 0}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          onClick={() => moveSection(index, 'down')}
                          disabled={index === (manualForm.secciones?.length || 0) - 1}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
                        >
                          <ArrowDown size={16} />
                        </button>
                        <button
                          onClick={() => removeSection(index)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div className="flex gap-4">
                          <div className="flex-1">
                            <label className="text-xs font-bold text-gray-400 uppercase">
                              Título Sección
                            </label>
                            <input
                              value={section.titulo}
                              onChange={e => updateSection(index, 'titulo', e.target.value)}
                              className="w-full p-2 border-b border-gray-200 focus:border-cyan font-bold text-lg outline-none"
                              placeholder="Ej. 1. Encendido de la bomba"
                            />
                          </div>
                          <div className="w-40">
                            <label className="text-xs font-bold text-gray-400 uppercase">
                              Tipo Bloque
                            </label>
                            <select
                              value={section.tipo}
                              onChange={e => updateSection(index, 'tipo', e.target.value)}
                              className={`w-full p-2 rounded border text-sm font-bold ${
                                section.tipo === 'advertencia'
                                  ? 'bg-red-50 text-red-600 border-red-200'
                                  : section.tipo === 'tip'
                                    ? 'bg-blue-50 text-blue-600 border-blue-200'
                                    : 'bg-white border-gray-200'
                              }`}
                            >
                              <option value="texto">Texto Normal</option>
                              <option value="tip">💡 Consejo (Tip)</option>
                              <option value="advertencia">⚠️ Advertencia</option>
                              <option value="paso">Paso Numerado</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-gray-400 uppercase">
                            Contenido
                          </label>
                          <textarea
                            value={section.contenido}
                            onChange={e => updateSection(index, 'contenido', e.target.value)}
                            className="w-full p-3 border border-gray-200 rounded bg-gray-50 focus:bg-white focus:ring-1 focus:ring-cyan outline-none resize-y min-h-[100px]"
                            placeholder="Escribe aquí las instrucciones..."
                          />
                        </div>

                        {/* Simple Image URL Input for MVP */}
                        <div className="flex items-center gap-2">
                          <ImageIcon size={16} className="text-gray-400" />
                          <input
                            placeholder="URL de imagen (opcional)"
                            value={section.imagenUrl || ''}
                            onChange={e => updateSection(index, 'imagenUrl', e.target.value)}
                            className="flex-1 p-2 border border-gray-200 rounded text-sm"
                          />
                        </div>
                      </div>

                      {/* Visual Indicators */}
                      {section.tipo === 'advertencia' && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-red-500 font-bold">
                          <AlertTriangle size={12} /> Se mostrará destacado en rojo en el PDF.
                        </div>
                      )}
                      {section.tipo === 'tip' && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-blue-500 font-bold">
                          <Lightbulb size={12} /> Se mostrará como consejo destacado en el PDF.
                        </div>
                      )}
                    </div>
                  ))}

                  {(!manualForm.secciones || manualForm.secciones.length === 0) && (
                    <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-xl">
                      <p className="text-gray-400">Añade secciones para construir el manual.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourceManagerPage;
