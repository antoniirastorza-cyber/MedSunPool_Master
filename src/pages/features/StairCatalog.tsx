import { ArrowRight } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Stair2DPlant from '../../components/stairs/Stair2DPlant';
import { DEFAULT_STAIR_PARAMS } from '../../services/escalerasCalculator';
import { StairType } from '../../types/stairs';

const StairCatalog: React.FC = () => {
  const navigate = useNavigate();

  const handleSelect = (type: StairType) => {
    navigate(`/stairs?mode=catalog&type=${type}`);
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-navy mb-2">Catálogo de Escaleras</h1>
        <p className="text-gray-500">
          Explore nuestra gama de escaleras prefabricadas de acero inoxidable AISI-316 y soluciones
          de obra integrada a medida.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* INOX */}
        <CatalogCard
          title="Escaleras INOX"
          description="Modelos estándar de acero inoxidable AISI-316. Disponibles en 3, 4, 5 y 6 peldaños. Instalación rápida y durabilidad garantizada."
          price="Desde 350€"
          onClick={() => handleSelect('inox')}
          img={<div className="text-6xl">🪜</div>}
        />

        {/* Interior Recta */}
        <CatalogCard
          title="Obra Interior Recta"
          description="Escalera de obra integrada en el vaso. Diseño rectangular clásico, ideal para optimizar el espacio de nado. Totalmente personalizable en dimensiones y recubrimiento."
          price="Personalizable"
          onClick={() => handleSelect('interior_recta')}
          img={
            <div className="w-full h-32 overflow-hidden relative">
              <Stair2DPlant type="interior_recta" params={DEFAULT_STAIR_PARAMS} />
            </div>
          }
        />

        {/* Interior Circular */}
        <CatalogCard
          title="Obra Interior Circular (Romana)"
          description="Elegante acceso con formas curvas (tipo Romana). Aporta distinción a la piscina y crea una zona de relax cómoda."
          price="Personalizable"
          onClick={() => handleSelect('interior_circular')}
          img={
            <div className="w-full h-32 overflow-hidden relative">
              <Stair2DPlant type="interior_circular" params={DEFAULT_STAIR_PARAMS} />
            </div>
          }
        />

        {/* Exterior */}
        <CatalogCard
          title="Acceso Exterior / Playa"
          description="Solución para piscinas desbordantes o accesos tipo playa. Construcción adosada al vaso principal."
          price="Personalizable"
          onClick={() => handleSelect('exterior')}
          img={
            <div className="w-full h-32 overflow-hidden relative">
              <Stair2DPlant type="exterior" params={DEFAULT_STAIR_PARAMS} />
            </div>
          }
        />
      </div>
    </div>
  );
};

const CatalogCard: React.FC<{
  title: string;
  description: string;
  price: string;
  onClick: () => void;
  img: React.ReactNode;
}> = ({ title, description, price, onClick, img }) => (
  <div className="bg-white rounded-xl shadow-soft border border-gray-100 overflow-hidden hover:shadow-lg transition-all group">
    <div className="h-48 bg-gray-50 flex items-center justify-center p-4 border-b border-gray-100">
      {img}
    </div>
    <div className="p-6">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xl font-bold text-navy group-hover:text-cyan transition-colors">
          {title}
        </h3>
        <span className="bg-blue-50 text-blue-800 text-xs font-bold px-2 py-1 rounded">
          {price}
        </span>
      </div>
      <p className="text-gray-500 text-sm mb-4 line-clamp-3">{description}</p>
      <button
        onClick={onClick}
        className="w-full py-2 border border-gray-200 rounded-lg text-gray-600 font-bold hover:bg-gray-50 flex items-center justify-center gap-2"
      >
        Configurar <ArrowRight size={16} />
      </button>
    </div>
  </div>
);

export default StairCatalog;
