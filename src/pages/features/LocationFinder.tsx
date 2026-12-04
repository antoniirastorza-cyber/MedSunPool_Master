import React, { useState } from 'react';
import { findPoolLocations } from '../../services/gemini';
import { MapPin, Search, Loader2 } from 'lucide-react';

const LocationFinder: React.FC = () => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ text: string; chunks: any[] } | null>(null);
  const [loading, setLoading] = useState(false);

  // Mock location for SF (default if geolocation fails or isn't granted yet)
  const [userLoc, setUserLoc] = useState({ lat: 37.7749, lng: -122.4194 });

  const handleSearch = async () => {
    if (!query) return;
    setLoading(true);
    try {
      // Try to get real location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async position => {
            const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
            setUserLoc(loc);
            const data = await findPoolLocations(query, loc);
            setResult(data);
            setLoading(false);
          },
          async err => {
            console.warn('Geo denied, using default', err);
            const data = await findPoolLocations(query, userLoc);
            setResult(data);
            setLoading(false);
          }
        );
      } else {
        const data = await findPoolLocations(query, userLoc);
        setResult(data);
        setLoading(false);
      }
    } catch (e) {
      alert('Error searching maps.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-navy mb-6 flex items-center gap-2">
        <MapPin className="text-cyan" />
        Buscador de Proveedores y Obras
      </h1>

      <div className="bg-white p-6 rounded-[12px] shadow-soft mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Ej: Proveedores de cloro cerca de mí, Piscinas públicas cercanas..."
            className="flex-1 h-[44px] border border-gray-300 rounded-lg px-4 focus:border-cyan focus:ring-1 focus:ring-cyan"
          />
          <button
            onClick={handleSearch}
            disabled={loading}
            className="bg-navy text-white px-6 rounded-lg hover:bg-[#152e4d] disabled:opacity-70"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Search />}
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white p-6 rounded-[12px] shadow-soft">
          <div className="prose max-w-none text-gray-700 mb-6">
            {/* Simple markdown render or text display */}
            <p className="whitespace-pre-wrap">{result.text}</p>
          </div>

          {result.chunks && result.chunks.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {result.chunks.map((chunk: any, i: number) => {
                const mapData = chunk.web?.uri ? chunk.web : chunk.maps; // Handle web or maps grounding
                if (!mapData) return null;

                return (
                  <a
                    key={i}
                    href={mapData.uri || mapData.googleMapsUri}
                    target="_blank"
                    rel="noreferrer"
                    className="block p-4 border border-gray-100 rounded-lg hover:shadow-md transition-shadow bg-gray-50"
                  >
                    <h4 className="font-bold text-navy mb-1">
                      {mapData.title || 'Resultado Mapa'}
                    </h4>
                    <p className="text-xs text-cyan flex items-center gap-1">
                      <MapPin size={12} />
                      Ver en Google Maps
                    </p>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LocationFinder;
