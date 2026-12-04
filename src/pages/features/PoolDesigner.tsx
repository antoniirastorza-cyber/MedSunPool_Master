import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { generatePoolDesign, editPoolImage } from '../../services/gemini';
import { Loader2, ImagePlus, Wand2, Download, ArrowLeft } from 'lucide-react';

const PoolDesigner: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'generate' | 'edit'>('generate');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [fileInput, setFileInput] = useState<File | null>(null);

  // Image Generation Handlers
  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    try {
      const result = await generatePoolDesign(prompt, '16:9', '1K');
      setImages(result);
      if (result.length > 0) setSelectedImage(result[0]);
    } catch (err) {
      alert('Error generating image. Check console.');
    } finally {
      setLoading(false);
    }
  };

  // Image Edit Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileInput(file);
      const reader = new FileReader();
      reader.onload = end => {
        if (end.target?.result) setSelectedImage(end.target.result as string);
      };
      reader.readAsDataURL(file);
      setMode('edit');
    }
  };

  const handleEdit = async () => {
    if (!selectedImage || !prompt) return;
    setLoading(true);
    try {
      const newImage = await editPoolImage(selectedImage, prompt);
      if (newImage) {
        setImages(prev => [newImage, ...prev]);
        setSelectedImage(newImage);
      }
    } catch (err) {
      alert('Edit failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-navy transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Volver al Inicio
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold text-navy">Diseñador de Piscinas AI</h1>
        <div className="flex gap-2 bg-white rounded-lg p-1 shadow-sm">
          <button
            onClick={() => setMode('generate')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${mode === 'generate' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            Generar Nuevo
          </button>
          <button
            onClick={() => setMode('edit')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${mode === 'edit' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            Editar Existente
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft h-fit">
          {mode === 'edit' && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subir Foto Base
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-cyan/10 file:text-cyan hover:file:bg-cyan/20"
              />
            </div>
          )}

          <label className="block text-sm font-medium text-gray-700 mb-2">
            {mode === 'generate' ? 'Descripción de la Piscina' : 'Instrucciones de Edición'}
          </label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder={
              mode === 'generate'
                ? 'Una piscina infinita moderna con vistas al mar al atardecer...'
                : 'Añade luces LED azules en el agua...'
            }
            className="w-full p-3 border border-gray-300 rounded-lg h-32 focus:border-cyan focus:ring-1 focus:ring-cyan mb-4 resize-none"
          ></textarea>

          <button
            onClick={mode === 'generate' ? handleGenerate : handleEdit}
            disabled={loading || !prompt || (mode === 'edit' && !selectedImage)}
            className="w-full h-[44px] bg-navy text-white rounded-lg font-medium hover:bg-[#152e4d] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />}
            {mode === 'generate' ? 'Generar Diseño' : 'Aplicar Cambios'}
          </button>

          {mode === 'generate' && (
            <p className="text-xs text-gray-400 mt-3">
              Powered by Gemini 3 Pro Image Preview.
              <br />
              Soporta resoluciones hasta 4K.
            </p>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-2">
          <div className="bg-white p-4 rounded-[12px] shadow-soft min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt="Design Preview"
                className="w-full h-full object-contain rounded"
              />
            ) : (
              <div className="text-center text-gray-400">
                <ImagePlus size={48} className="mx-auto mb-2 opacity-50" />
                <p>La vista previa aparecerá aquí</p>
              </div>
            )}

            {selectedImage && (
              <a
                href={selectedImage}
                download="medsunpool-design.png"
                className="absolute bottom-4 right-4 bg-white/90 p-2 rounded-full shadow hover:bg-white text-navy"
              >
                <Download size={20} />
              </a>
            )}
          </div>

          {/* History Gallery */}
          {images.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 ${selectedImage === img ? 'border-cyan' : 'border-transparent'}`}
                >
                  <img src={img} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PoolDesigner;
