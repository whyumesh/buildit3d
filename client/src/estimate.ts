// Rough price estimate for an uploaded 3D file, shown in the upload form.
// All prices come from the Buildit3D quote engine in quote-engine.js (rates and settings at its top).
// This file only feeds it the measured model: size slider (scale), material chip and quantity.
// The final price is always Soham's, sent on WhatsApp.
import "./quote-engine.js";

type EngineQuote = { grams: number; hours: number; cost: number; low: number; high: number; fitsBed: boolean; sizeMm: number[] };
type Engine = { quote(m: { volumeMm3: number; areaMm2: number; size: number[] }, material: string, qty: number): EngineQuote };
const engine = (globalThis as unknown as { B3DQuote: Engine }).B3DQuote;

export type Geometry = { volumeCm3: number; areaCm2: number; size: [number, number, number] };

/** Price range for qty copies at the given scale (1 = 100%). Grams and hours are for all copies. */
export function estimate(g: Geometry, material: string, qty: number, scale = 1) {
  const q = engine.quote(
    { volumeMm3: g.volumeCm3 * 1000 * scale ** 3, areaMm2: g.areaCm2 * 100 * scale ** 2, size: g.size.map((v) => v * scale) },
    material,
    qty,
  );
  return { grams: q.grams * qty, hours: q.hours * qty, low: q.low, high: q.high };
}

/** Volume (signed tetrahedra) and surface area of a triangle soup, in mm. */
export function measure(positions: Float32Array): { volumeMm3: number; areaMm2: number } {
  let vol = 0, area = 0;
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2];
    const bx = positions[i + 3], by = positions[i + 4], bz = positions[i + 5];
    const cx = positions[i + 6], cy = positions[i + 7], cz = positions[i + 8];
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    area += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
  }
  return { volumeMm3: Math.abs(vol), areaMm2: area };
}

export const BED_MM = 256;
