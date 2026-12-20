// Rough price estimate for an uploaded 3D file, shown in the upload form.
// All prices come from the Buildit3D quote engine in quote-engine.js (rates and settings at its top).
// This file only feeds it the measured model: size slider (scale), material chip and quantity.
// The final price is always Soham's, sent on WhatsApp.
import "./quote-engine.js";

type Measured = { volumeMm3: number; areaMm2: number; size: number[]; overhangMm2: number; overhangHeightMm3: number };
type EngineQuote = { grams: number; hours: number; cost: number; low: number; high: number; fitsBed: boolean; sizeMm: number[] };
type Engine = { quote(m: Measured, material: string, qty: number): EngineQuote; measurePositions(p: ArrayLike<number>): Measured };
const engine = (globalThis as unknown as { B3DQuote: Engine }).B3DQuote;

export type Geometry = {
  volumeCm3: number; areaCm2: number; size: [number, number, number];
  overhangCm2: number; overhangHeightCm3: number;   // area facing down steeper than 45 deg (needs support), and that area x its height
};

/** Price range for qty copies at the given scale (1 = 100%). Grams and hours are for all copies. */
export function estimate(g: Geometry, material: string, qty: number, scale = 1) {
  const q = engine.quote(
    {
      volumeMm3: g.volumeCm3 * 1000 * scale ** 3, areaMm2: g.areaCm2 * 100 * scale ** 2, size: g.size.map((v) => v * scale),
      overhangMm2: g.overhangCm2 * 100 * scale ** 2, overhangHeightMm3: g.overhangHeightCm3 * 1000 * scale ** 3,
    },
    material,
    qty,
  );
  return { grams: q.grams * qty, hours: q.hours * qty, low: q.low, high: q.high };
}

/** Volume, surface area and overhang of a triangle soup in mm, Z up (the engine's own measurement). */
export function measure(positions: Float32Array) {
  return engine.measurePositions(positions);
}

export const BED_MM = 256;
