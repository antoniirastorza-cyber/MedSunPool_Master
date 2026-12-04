import React from 'react';
import { StairParams, StairType } from '../../types/stairs';

interface Stair2DSideProps {
  type: StairType;
  params: StairParams;
}

const Stair2DSide: React.FC<Stair2DSideProps> = ({ type, params }) => {
  if (type === 'inox') {
    return null;
  }

  const depth = params.poolDimensions?.depth || 1.4;
  const steps = params.numeroEscalones || 3;
  const stepHeight = depth / steps;
  const treadDepth = params.profundidadHuella || 0.3;

  const scale = 150; // Pixels per meter (Vertical emphasis)
  const canvasH = depth * scale + 50;

  // Calculate Total Run for Canvas Width
  const totalRun = steps * treadDepth;
  // Canvas width large enough to show total run + padding
  const canvasW = Math.max(totalRun * scale + 100, 300);

  const startX = 50;
  const startY = 20; // Top edge (Water level reference / Deck)

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">
        {type === 'exterior' ? 'Vista Perfil (Corte Cajón)' : 'Vista Alzado (Lateral)'}
      </h3>
      <div className="border border-gray-200 bg-white p-2 rounded overflow-auto max-w-full">
        <svg width={canvasW} height={canvasH} viewBox={`0 0 ${canvasW} ${canvasH}`}>
          {/* Water Level */}
          <line
            x1="0"
            y1={startY}
            x2="100%"
            y2={startY}
            stroke="#29b6f6"
            strokeDasharray="5,5"
            strokeWidth="2"
          />
          <text x="5" y={startY - 5} fill="#29b6f6" fontSize="10">
            Nivel Agua
          </text>

          {/* Pool Wall (Left Side Reference) */}
          <line
            x1={startX}
            y1={startY - 20}
            x2={startX}
            y2={startY + depth * scale}
            stroke="#37474f"
            strokeWidth="4"
          />

          {/* Pool Floor */}
          <line
            x1={startX}
            y1={startY + depth * scale}
            x2={canvasW}
            y2={startY + depth * scale}
            stroke="#37474f"
            strokeWidth="4"
          />

          {/* Stairs Profile Path (Optional visual aid, but Rects are better) */}

          {/* Draw Steps as Rects */}
          {Array.from({ length: steps }).map((_, i) => {
            // Logic: Draw descending steps.
            // i=0 is Top Step.
            // For Exterior: Steps are attached to "Wall" but conceptually outside?
            // "Vista Perfil" implies section.
            // We draw steps extending from Wall (startX) to Right (startX + totalRun).
            // Or Left?
            // Usually Side View of Interior Stair: Extends Right (Into Pool).
            // Side View of Exterior Stair: Extends Left (Away)?
            // User requested "Perfil lateral o corte más adecuado".
            // Let's draw Exterior extending LEFT from StartX?
            // Check canvas space. StartX=50. Left is tight.
            // Let's standardise: Wall is the vertical line. Steps extend from it.
            // For Exterior, let's just label it "Exterior" and draw extending Right for clarity,
            // OR move StartX to the Right side and draw extending Left.
            // Let's stick to Right extension (Generic Profile) but label correctly.
            // Actually, if we use type=='exterior', let's flip it?

            const isExterior = type === 'exterior';

            // If Exterior, let's place Wall at "canvasW - 50" and draw Left?
            // Or just draw the "Box Profile".
            // Let's keep it simple: Draw steps descending.

            // X position:
            // i=0 (Top): X = ...
            // Let's assume Profile View: Steps go from High (Near Wall) to Low (Far).
            // Wait. Center Exterior: High (Far) to Low (Near Pool).
            // So Steps go TOWARDS Wall (Pool).
            // Corner Exterior: High (Far) to Low (Corner).
            // So Steps go TOWARDS Corner (Wall end).

            // So in both cases, High Step is Far, Low Step is Near Wall.
            // So if Wall is at StartX (Left), Steps should approach it from Right?
            // Or Wall is at X, Steps approach from X+TotalRun?

            // Let's draw: Wall at Left (StartX).
            // Steps Start at StartX + TotalRun (High). End at StartX (Low).
            // i=0 (High). X = StartX + TotalRun - tread.
            // i=N (Low). X = StartX.

            // Let's try that for Exterior.

            let rectX = 0;
            const rectY = startY + i * stepHeight * scale; // Descending Y
            const boxW = totalRun * scale;

            if (isExterior) {
              // High (i=0) is Far. Low (i=N) is Near Wall (StartX).
              // But usually "High" step is physically higher (Y).
              // Top step (i=0). Y = StartY.
              // Should be Farthest?
              // Top step surface is at H = -stepHeight.

              // Let's align with Description: "Desde parte alta (alejada) ... hasta parte baja (piscina/esquina)".
              // High part = Away.
              // Low part = Wall.

              // So i=0 (Top/High) should be at X = Far.
              // i=steps-1 (Bottom/Low) should be at X = Near.

              // Distance from Wall:
              // Step 0: Dist = totalRun - tread.
              // Step N: Dist = 0.

              rectX = startX + (steps - 1 - i) * treadDepth * scale;

              // If i=0: X = startX + (N-1)*tread. (Far Right).
              // If i=N-1: X = startX + 0. (Near Wall).

              // Wait. i=0 is Top Step (Y near 0).
              // Correct.

              // Box Background for Exterior
              if (i === 0) {
                // Draw Box from StartX to StartX+TotalRun.
                // Height = Depth.
                return (
                  <g key="box-bg">
                    <rect
                      x={startX}
                      y={startY - 20} // Coping
                      width={boxW}
                      height={depth * scale + 20}
                      fill="#eee"
                      stroke="#999"
                    />
                    {/* Render Step 0 */}
                    <rect
                      x={rectX}
                      y={rectY}
                      width={treadDepth * scale}
                      height={stepHeight * scale}
                      fill="#ffd54f"
                      stroke="#ff6f00"
                      opacity="0.8"
                    />
                    <text x={rectX + 5} y={rectY + 15} fontSize="10" fill="#ae6b00">
                      {i + 1}
                    </text>
                  </g>
                );
              }
            } else {
              // Interior: High (Near Wall) -> Low (Far).
              // i=0 (Top) is Near Wall.
              rectX = startX + i * treadDepth * scale;
            }

            return (
              <g key={i}>
                <rect
                  x={rectX}
                  y={rectY}
                  width={treadDepth * scale}
                  height={stepHeight * scale}
                  fill="#ffd54f"
                  opacity="0.8"
                  stroke="#ff6f00"
                />
                <text x={rectX + 5} y={rectY + 15} fontSize="10" fill="#ae6b00">
                  {i + 1}
                </text>
              </g>
            );
          })}

          <text
            x={startX + 10}
            y={startY + depth * scale - 10}
            className="font-bold text-xs"
            fill="#333"
          >
            Profundidad: {depth}m
          </text>
          <text
            x={startX + 10}
            y={startY + depth * scale + 20}
            className="font-bold text-xs"
            fill="#333"
          >
            {steps} Escalones ({treadDepth}m huella)
          </text>
        </svg>
      </div>
    </div>
  );
};

export default Stair2DSide;
