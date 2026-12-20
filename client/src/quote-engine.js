/* Buildit3D quote engine: prices a print from the real mesh.
   Pricing = the shop's own calculator (pricing.py + printshop.json): filament + machine time + 20% failure
   allowance + Rs 100 handling once per order, at a 40% minimum margin. That is the low end of the range.
   Grams and hours are fitted to 23 real Bambu Studio slices of past jobs; the range top (1.5x) is fitted to
   what Soham actually charged on print-only jobs (back-test report: out/quote_engine_backtest/ in the shop folder). */
(function (root) {
  const SETTINGS = {
    // money (printshop.json)
    handling: 100, machinePerHour: 40, failure: 0.20, margin: 0.40, minimum: 200,   // website-only minimum (Soham 2026-12-20); shop quotes keep printshop.json's Rs 350
    rangeUp: 1.5, roundTo: 50,
    materials: {   // perGram = Rs/kg / 1000, ABS includes the 30% slow-spool markup
      PLA: { density: 1.24, perGram: 0.65 }, PETG: { density: 1.27, perGram: 1.10 }, ABS: { density: 1.04, perGram: 1.508 } },
    // grams: walls + 15% infill, plus supports under overhangs (> 45 degrees)
    shellMm: 1.0, infill: 0.15, supportGrams: 0.037,
    // hours: speed grows with the plate's grams up to a top speed; supports add time per cm2 of overhang
    gramsPerHour: 22, gramsPerHourBig: 36, rateSlope: 0.31, supportHoursPerCm2: 0.025,
    layerMm: 0.2, minSecondsPerLayer: 8, bed: [256, 256, 256]
  };
  function parseSTL(buf) {
    const dv = new DataView(buf);
    const n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    const isBinary = buf.byteLength === 84 + n * 50 && n > 0;
    const tris = [];
    if (isBinary) {
      for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12, t = []; for (let k = 0; k < 9; k++) t.push(dv.getFloat32(o + k * 4, true)); tris.push(t); }
    } else {
      const txt = new TextDecoder().decode(buf);
      const re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g;
      let m, cur = [];
      while ((m = re.exec(txt))) { cur.push(+m[1], +m[2], +m[3]); if (cur.length === 9) { tris.push(cur); cur = []; } }
    }
    return tris;
  }
  /** Measure a flat list of triangle corners [ax,ay,az,bx,...] in mm, Z up (as printed). */
  function measurePositions(p) {
    let vol = 0, area = 0, over = 0, overH = 0;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i++) { const a = i % 3; if (p[i] < mn[a]) mn[a] = p[i]; if (p[i] > mx[a]) mx[a] = p[i]; }
    const zmin = mn[2];
    for (let i = 0; i + 8 < p.length; i += 9) {
      const ax = p[i], ay = p[i + 1], az = p[i + 2], bx = p[i + 3], by = p[i + 4], bz = p[i + 5], cx = p[i + 6], cy = p[i + 7], cz = p[i + 8];
      vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz);
      if (!len) continue;
      area += len / 2;
      const down = -nz / len;   // 1 = facing straight down
      if (down > 0.999 && Math.max(az, bz, cz) < zmin + 0.3) continue;       // sits on the bed
      if (down > 0.707) { const proj = (len / 2) * down; over += proj; overH += proj * ((az + bz + cz) / 3 - zmin); }
    }
    return { volumeMm3: Math.abs(vol), areaMm2: area, size: mx.map((v, i) => v - mn[i]),
      overhangMm2: over, overhangHeightMm3: overH, triangles: Math.floor(p.length / 9) };
  }
  function measure(tris) {
    const p = new Float64Array(tris.length * 9);
    tris.forEach((t, i) => { for (let k = 0; k < 9; k++) p[i * 9 + k] = t[k]; });
    return measurePositions(p);
  }
  /** m: measurePositions() result (already scaled). Returns grams and hours per copy, and the price range for qty copies. */
  function quote(m, material = 'PLA', qty = 1, s = SETTINGS) {
    qty = Math.max(1, Math.round(qty) || 1);
    const mat = s.materials[material] || s.materials.PLA;
    const shell = Math.min(m.volumeMm3, m.areaMm2 * s.shellMm);
    const supportCm3 = s.supportGrams * (m.overhangHeightMm3 || 0) / 1000;
    const grams = ((shell + (m.volumeMm3 - shell) * s.infill) / 1000 + supportCm3) * mat.density;
    // copies print together on one plate: speed and the minimum layer time count for the whole batch
    const batchGrams = grams * qty;
    const rate = Math.min(s.gramsPerHourBig, s.gramsPerHour + s.rateSlope * batchGrams);
    const layers = Math.min(...m.size) > 0 ? m.size[2] / s.layerMm : 0;
    const batchHours = Math.max(batchGrams / rate + qty * s.supportHoursPerCm2 * (m.overhangMm2 || 0) / 100,
      layers * s.minSecondsPerLayer / 3600);
    const printCost = batchGrams * mat.perGram + batchHours * s.machinePerHour;
    const cost = s.handling + printCost * (1 + s.failure);
    const low = Math.max(s.minimum, Math.ceil(cost / (1 - s.margin) / s.roundTo) * s.roundTo);
    const high = Math.max(low, Math.round(low * s.rangeUp / s.roundTo) * s.roundTo);
    const fits = m.size.slice().sort((a, b) => a - b).every((v, i) => v <= s.bed.slice().sort((a, b) => a - b)[i]);
    return { grams: +grams.toFixed(1), hours: +(batchHours / qty).toFixed(2), cost: Math.round(cost),
      low, high, fitsBed: fits, sizeMm: m.size.map(v => +v.toFixed(1)) };
  }
  const api = { SETTINGS, parseSTL, measure, measurePositions, quote };
  if (typeof module !== 'undefined') module.exports = api; else root.B3DQuote = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
