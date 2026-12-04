import { Download, Eye, EyeOff, Image as ImageIcon, PlayCircle, Trash2 } from 'lucide-react';
import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { saveProjectMedia } from '../../services/multimediaService';
import { ProyectoMultimedia, UserRole } from '../../types';

interface Props {
  mediaCollection: ProyectoMultimedia;
  onUpdate: (updated: ProyectoMultimedia) => void;
}

const ProjectGallery: React.FC<Props> = ({ mediaCollection, onUpdate }) => {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;

  const toggleImageVisibility = async (id: string) => {
    const updatedImgs = mediaCollection.imagenes.map(img =>
      img.id === id ? { ...img, visible: !img.visible } : img
    );
    const updated = { ...mediaCollection, imagenes: updatedImgs };
    await saveProjectMedia(updated);
    onUpdate(updated);
  };

  const toggleVideoVisibility = async (id: string) => {
    const updatedVids = mediaCollection.videos.map(v =>
      v.id === id ? { ...v, visible: !v.visible } : v
    );
    const updated = { ...mediaCollection, videos: updatedVids };
    await saveProjectMedia(updated);
    onUpdate(updated);
  };

  const deleteImage = async (id: string) => {
    if (!window.confirm('¿Borrar imagen?')) return;
    const updatedImgs = mediaCollection.imagenes.filter(img => img.id !== id);
    const updated = { ...mediaCollection, imagenes: updatedImgs };
    await saveProjectMedia(updated);
    onUpdate(updated);
  };

  const deleteVideo = async (id: string) => {
    if (!window.confirm('¿Borrar vídeo?')) return;
    const updatedVids = mediaCollection.videos.filter(v => v.id !== id);
    const updated = { ...mediaCollection, videos: updatedVids };
    await saveProjectMedia(updated);
    onUpdate(updated);
  };

  return (
    <div className="space-y-8">
      {/* Images Section */}
      <div>
        <h3 className="font-bold text-navy mb-4 flex items-center gap-2 border-b pb-2">
          <ImageIcon size={20} className="text-cyan" /> Renders ({mediaCollection.imagenes.length})
        </h3>
        {mediaCollection.imagenes.length === 0 && (
          <p className="text-gray-400 italic text-sm">Sin imágenes generadas.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaCollection.imagenes.map(img => (
            <div
              key={img.id}
              className="group relative rounded-xl overflow-hidden shadow-sm border border-gray-100 bg-gray-50"
            >
              <img src={img.url} className="w-full aspect-video object-cover" />

              {/* Overlay for Actions */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3">
                <div className="flex gap-2">
                  <a
                    href={img.url}
                    download
                    className="p-2 bg-white text-navy rounded-full hover:scale-110 transition-transform"
                  >
                    <Download size={16} />
                  </a>
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => toggleImageVisibility(img.id)}
                        className={`p-2 rounded-full hover:scale-110 ${img.visible ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}
                      >
                        {img.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                      <button
                        onClick={() => deleteImage(img.id)}
                        className="p-2 bg-red-500 text-white rounded-full hover:scale-110"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
                <span className="text-white text-xs bg-black/50 px-2 py-1 rounded">
                  {img.ratio}
                </span>
              </div>

              {/* Status Badge (Always visible) */}
              <div className="absolute top-2 left-2">
                {!img.visible && isAdmin && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                    Oculto
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Videos Section */}
      <div>
        <h3 className="font-bold text-navy mb-4 flex items-center gap-2 border-b pb-2">
          <PlayCircle size={20} className="text-purple-500" /> Vídeos Promocionales (
          {mediaCollection.videos.length})
        </h3>
        {mediaCollection.videos.length === 0 && (
          <p className="text-gray-400 italic text-sm">Sin vídeos generados.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaCollection.videos.map(vid => (
            <div
              key={vid.id}
              className="bg-black rounded-xl overflow-hidden shadow-lg relative group"
            >
              <video src={vid.url} controls className="w-full aspect-video object-cover" />

              <div className="p-3 bg-white flex justify-between items-center">
                <div className="text-xs text-gray-500">
                  <span className="block font-bold text-navy">{vid.estiloCamara}</span>
                  <span>
                    {vid.duracion}s • {vid.musica}
                  </span>
                </div>
                <div className="flex gap-1">
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => toggleVideoVisibility(vid.id)}
                        className={`p-1.5 rounded hover:bg-gray-100 ${vid.visible ? 'text-green-500' : 'text-gray-400'}`}
                      >
                        {vid.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                      <button
                        onClick={() => deleteVideo(vid.id)}
                        className="p-1.5 rounded hover:bg-red-50 text-red-500"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProjectGallery;
