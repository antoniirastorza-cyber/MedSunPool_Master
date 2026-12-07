import { AlertTriangle, Droplets, Gauge, Ruler, Wrench } from 'lucide-react';
import React from 'react';
import { LADOS_CASETA_OPTIONS } from '../../features/presupuestos/services/hidraulicaCalculator';
import {
  ConfiguracionHidraulica,
  HidraulicaCalculo,
  LadoCaseta,
} from '../../features/presupuestos/types/presupuestos';

interface HidraulicaConfigPanelProps {
  config: ConfiguracionHidraulica;
  calculo: HidraulicaCalculo;
  onChange: (next: ConfiguracionHidraulica) => void;
  compact?: boolean;
}

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const HidraulicaConfigPanel: React.FC<HidraulicaConfigPanelProps> = ({
  config,
  calculo,
  onChange,
  compact = false,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-navy flex items-center gap-1.5">
            <Wrench size={15} className="text-cyan" />
            Instalación Hidráulica y Distancia a Caseta
          </h4>
          <p className="text-xs text-slate-500">
            Calcula diámetros PVC (Ø50 / Ø63 mm), metros lineales y accesorios hacia la depuradora.
          </p>
        </div>

        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={config.incluirHidraulicaEnPresupuesto}
            onChange={e =>
              onChange({ ...config, incluirHidraulicaEnPresupuesto: e.target.checked })
            }
            className="w-4 h-4 rounded accent-cyan"
          />
          Sumar en presupuesto
        </label>
      </div>

      {/* Distancia a caseta */}
      <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Ruler size={13} className="text-cyan" />
            Distancia de piscina a caseta depuradora
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={50}
              step={0.5}
              aria-label="Distancia a caseta en metros"
              value={config.distanciaCasetaM}
              onChange={e => {
                const v = parseFloat(e.target.value);
                onChange({
                  ...config,
                  distanciaCasetaM: Number.isFinite(v) ? Math.min(50, Math.max(1, v)) : 1,
                });
              }}
              className="w-16 px-2 py-1 border border-slate-300 rounded text-xs font-mono font-bold text-navy bg-white text-right"
            />
            <span className="text-xs font-semibold text-slate-600">m</span>
          </div>
        </div>
        <input
          type="range"
          min={1}
          max={40}
          step={0.5}
          value={Math.min(40, config.distanciaCasetaM)}
          onChange={e =>
            onChange({
              ...config,
              distanciaCasetaM: parseFloat(e.target.value) || 6,
            })
          }
          className="w-full accent-cyan cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>1 m (junto al vaso)</span>
          <span>10 m (salto a Ø63)</span>
          <span>25+ m</span>
        </div>
      </div>

      {/* Ubicación salida a caseta */}
      <div>
        <span className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
          Salida de tuberías hacia caseta
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {LADOS_CASETA_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...config, ladoCaseta: opt.id as LadoCaseta })}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border text-left transition-colors ${
                config.ladoCaseta === opt.id
                  ? 'bg-navy text-white border-navy'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-cyan'
              }`}
            >
              {compact ? opt.shortLabel : opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resumen técnico de diámetros y empotrables */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200">
          <div className="text-[10px] font-bold text-sky-800 uppercase flex items-center gap-1">
            <Gauge size={11} />
            Aspiración PVC
          </div>
          <div className="text-base font-extrabold text-sky-950 font-mono">
            Ø {calculo.diametroAspiracionMm} mm
          </div>
          <div className="text-[10px] text-sky-700">
            {calculo.numSkimmers} skim. + {calculo.numSumideros} sum. · {calculo.velocidadAspiracionMs} m/s
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
          <div className="text-[10px] font-bold text-emerald-800 uppercase flex items-center gap-1">
            <Droplets size={11} />
            Impulsión PVC
          </div>
          <div className="text-base font-extrabold text-emerald-950 font-mono">
            Ø {calculo.diametroImpulsionMm} mm
          </div>
          <div className="text-[10px] text-emerald-700">
            {calculo.numImpulsores} boquillas · Q={calculo.caudalDisenoM3h} m³/h
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200/70">
        {calculo.justificacionDiametro}
      </p>

      {calculo.avisoSkimmers && (
        <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{calculo.avisoSkimmers}</span>
        </div>
      )}

      {/* Desglose resumido de metros y accesorios */}
      <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
        <div className="flex justify-between items-center text-xs font-bold text-navy">
          <span>Total tubería PVC (+15% margen): {calculo.metrosTotalesM} ml</span>
          <span className="text-emerald-700 font-mono">{fmt(calculo.costeTotal)} €</span>
        </div>
        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
          {calculo.componentes.map(comp => (
            <div
              key={comp.id}
              className="flex justify-between items-center text-[11px] text-slate-600"
            >
              <span className="truncate pr-2">
                {comp.cantidad} {comp.unidad} · {comp.concepto}
              </span>
              <span className="font-mono font-semibold text-slate-800 whitespace-nowrap">
                {fmt(comp.subtotal)} €
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HidraulicaConfigPanel;
