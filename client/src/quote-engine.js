/* Buildit3D quote engine: prices a print from the real mesh. */
(function (root) {
  const SETTINGS = {
    handling: 100, machinePerHour: 48, markup: 2.2, minimum: 350, rangeUp: 1.25, roundTo: 10,
    materials: { PLA: { density: 1.24, perGram: 1.0 }, PETG: { density: 1.27, perGram: 1.2 }, ABS: { density: 1.04, perGram: 1.2 } },
    // Grams and hours tuned 2026-12-20 on 23 real Bambu Studio slices of past jobs (back-test report in the shop folder):
    // supportFactor 1.10 -> 1.0, gramsPerHour 12 -> 8, gramsPerHourBig 35 -> 30, rateSlope 0.04 -> 0.55, warmupHours 0.25 -> 0.
    shellMm: 1.0, infill: 0.15, supportFactor: 1.0, gramsPerHour: 8, gramsPerHourBig: 30, rateSlope: 0.55,
    warmupHours: 0, layerMm: 0.2, minSecondsPerLayer: 8, bed: [256, 256, 256]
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
  function measure(tris) {
    let vol = 0, area = 0;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const t of tris) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = t;
      vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      area += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      for (let k = 0; k < 9; k++) { const a = k % 3; if (t[k] < mn[a]) mn[a] = t[k]; if (t[k] > mx[a]) mx[a] = t[k]; }
    }
    return { volumeMm3: Math.abs(vol), areaMm2: area, size: mx.map((v, i) => v - mn[i]), triangles: tris.length };
  }
  function round(x, s) { return Math.round(x / s.roundTo) * s.roundTo; }
  function quote(m, material = 'PLA', qty = 1, s = SETTINGS) {
    const mat = s.materials[material] || s.materials.PLA;
    const shell = Math.min(m.volumeMm3, m.areaMm2 * s.shellMm);
    const printedCm3 = (shell + (m.volumeMm3 - shell) * s.infill) / 1000 * s.supportFactor;
    const grams = printedCm3 * mat.density;
    const layers = Math.min(...m.size) > 0 ? m.size[2] / s.layerMm : 0;
    // Copies print together on one plate: speed and the minimum layer time count for the whole batch, not per copy.
    const batchGrams = grams * qty;
    const rate = Math.min(s.gramsPerHourBig, s.gramsPerHour + s.rateSlope * batchGrams);
    const hours = Math.max(s.warmupHours + batchGrams / rate, layers * s.minSecondsPerLayer / 3600) / qty;
    const cost = s.handling + hours * s.machinePerHour + grams * mat.perGram;
    const each = cost * s.markup;
    const total = Math.max(s.minimum, (each - s.handling * (s.markup - 1)) * qty + s.handling * (s.markup - 1));
    const fits = m.size.slice().sort((a, b) => a - b).every((v, i) => v <= s.bed.slice().sort((a, b) => a - b)[i]);
    return { grams: +grams.toFixed(1), hours: +hours.toFixed(2), cost: Math.round(cost),
      low: round(total, s), high: round(total * s.rangeUp, s), fitsBed: fits, sizeMm: m.size.map(v => +v.toFixed(1)) };
  }
  const api = { SETTINGS, parseSTL, measure, quote };
  if (typeof module !== 'undefined') module.exports = api; else root.B3DQuote = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
