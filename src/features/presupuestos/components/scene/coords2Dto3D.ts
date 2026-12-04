import { Vector2D } from './types';

export interface CoordTransformConfig {
  scale: number; // unidades 3D (normalmente 1:1 en Three.js si trabajamos en metros)
  origin2D: { x: number; y: number }; // referencia en el plano (ej: centro de la piscina)
}

export const DEFAULT_TRANSFORM_CONFIG: CoordTransformConfig = {
  scale: 1,
  origin2D: { x: 0, y: 0 },
};

/**
 * Maps a 2D point (x, y) from the plan to a 3D point (x, y, z) in Three.js space.
 * By convention:
 * 2D X -> 3D X
 * 2D Y -> 3D Z (flat plane assumption, Y is up in 3D)
 * 3D Y -> 0 (ground level)
 */
export function map2DPointTo3D(
  point: Vector2D,
  config: CoordTransformConfig = DEFAULT_TRANSFORM_CONFIG
): [number, number, number] {
  // x,y del plano pasan a X,Z en 3D; Y es altura (0 por defecto)
  const X = (point.x - config.origin2D.x) * config.scale;
  const Z = (point.y - config.origin2D.y) * config.scale;
  const Y = 0;
  return [X, Y, Z];
}

/**
 * Maps 2D rotation (degrees) to 3D rotation (radians around Y axis).
 * Use this for objects standing on the floor.
 */
export function map2DRotationTo3D(degrees: number): [number, number, number] {
  // Konva rotates clockwise (usually), Three.js Y-axis rotation logic might need negation depending on setup.
  // Assuming standard React-Konva (deg) to Three (rad):
  // 3D Y rotation is standard for upright objects.
  const radians = (degrees * Math.PI) / 180;
  return [0, -radians, 0]; // Negate if coordinate systems mismatch (Screen Y down vs 3D Z forward)
}
