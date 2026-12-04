import { ChevronRight, FileText, Image as ImageIcon, Loader2, Video } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import MediaGenerator from '../../components/multimedia/MediaGenerator';
import ProjectGallery from '../../components/multimedia/ProjectGallery';
import { getProjectMedia, initProjectMedia } from '../../services/multimediaService';
import { getQuotes } from '../../services/presupuestosService';
import { PiscinaPersonalizadaPayload, ProyectoMultimedia } from '../../types';

const ProjectMediaHub: React.FC = () => {
  const [quotes, setQuotes] = useState<PiscinaPersonalizadaPayload[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<PiscinaPersonalizadaPayload | null>(null);
  const [mediaCollection, setMediaCollection] = useState<ProyectoMultimedia | null>(null);
  const [loadingQuotes, setLoadingQuotes] = useState(true);
  const [loadingMedia, setLoadingMedia] = useState(false);

  useEffect(() => {
    const load = async () => {
      const q = await getQuotes();
      setQuotes(q);
      setLoadingQuotes(false);
    };
    load();
  }, []);

  const handleSelectQuote = async (q: PiscinaPersonalizadaPayload) => {
    setSelectedQuote(q);
    setLoadingMedia(true);
    try {
      let media = await getProjectMedia(q.id!);
      if (!media) {
        media = await initProjectMedia(q.id!);
      }
      setMediaCollection(media);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMedia(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-navy text-white p-3 rounded-lg">
          <Video size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy">Hub Multimedia & Marketing</h1>
          <p className="text-sm text-gray-500">
            Genera renders y vídeos promocionales para tus proyectos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar: Quote Selector */}
        <div className="lg:col-span-4 bg-white rounded-[12px] shadow-soft p-6 h-fit max-h-[80vh] overflow-y-auto">
          <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
            <FileText size={20} className="text-cyan" /> Seleccionar Proyecto
          </h3>

          {loadingQuotes && (
            <div className="text-center py-4">
              <Loader2 className="animate-spin mx-auto" />
            </div>
          )}

          <div className="space-y-2">
            {quotes.map(quote => (
              <div
                key={quote.id}
                onClick={() => handleSelectQuote(quote)}
                className={`p-3 rounded-lg border cursor-pointer transition-colors flex justify-between items-center group ${selectedQuote?.id === quote.id ? 'border-cyan bg-cyan/5' : 'border-gray-100 hover:border-cyan/30'}`}
              >
                <div>
                  <div className="font-bold text-sm text-navy">{quote.clienteNombre}</div>
                  <div className="text-xs text-gray-500 flex gap-2">
                    <span>
                      {quote.largo}x{quote.ancho}m
                    </span>
                    <span>•</span>
                    <span>{quote.tipo}</span>
                  </div>
                </div>
                <ChevronRight
                  size={16}
                  className={`text-gray-300 group-hover:text-cyan ${selectedQuote?.id === quote.id ? 'text-cyan' : ''}`}
                />
              </div>
            ))}
            {!loadingQuotes && quotes.length === 0 && (
              <p className="text-sm text-gray-400 italic text-center">
                No hay presupuestos recientes.
              </p>
            )}
          </div>
        </div>

        {/* Main Content: Generator & Gallery */}
        <div className="lg:col-span-8 space-y-8">
          {selectedQuote ? (
            <>
              {/* Header for Selected Project */}
              <div className="bg-navy text-white p-6 rounded-[12px] shadow-md flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold">{selectedQuote.clienteNombre}</h2>
                  <p className="text-white/70 text-sm">
                    Piscina {selectedQuote.largo}x{selectedQuote.ancho}m | {selectedQuote.calidad}
                  </p>
                </div>
                <div className="text-right text-sm opacity-80">
                  ID: {selectedQuote.id?.substring(0, 6)}...
                </div>
              </div>

              {loadingMedia ? (
                <div className="text-center py-20">
                  <Loader2 className="animate-spin mx-auto text-navy" size={48} />
                </div>
              ) : (
                mediaCollection && (
                  <>
                    <MediaGenerator
                      quote={selectedQuote}
                      mediaCollection={mediaCollection}
                      onUpdate={setMediaCollection}
                    />

                    <ProjectGallery
                      mediaCollection={mediaCollection}
                      onUpdate={setMediaCollection}
                    />
                  </>
                )
              )}
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-[12px] shadow-soft border-2 border-dashed border-gray-200">
              <div className="bg-gray-50 p-6 rounded-full mb-4">
                <ImageIcon size={48} className="text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-500">Selecciona un proyecto</h3>
              <p className="text-sm text-gray-400 max-w-xs mt-2">
                Elige un presupuesto del menú izquierdo para empezar a generar contenido multimedia.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectMediaHub;
