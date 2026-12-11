// Lays photos out on magazine pages without cropping them.
// A page holds 1-4 photos in rows or in columns; every photo keeps its own shape.
(function (root) {
  let GAP = 22, CAP = 26;            // space between photos; caption line under each photo (set by config)

  // Every way to split [0..n) into up to `max` runs, in order.
  function splits(n, max) {
    const out = [];
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      const groups = [[0]];
      for (let i = 1; i < n; i++) (mask >> (i - 1) & 1 ? groups.push([i]) : groups[groups.length - 1].push(i));
      if (groups.length <= max) out.push(groups);
    }
    return out;
  }

  // Rows: each row is as wide as the page; the page narrows if the rows are too tall together.
  function asRows(as, rows, W, H) {
    const A = rows.map(r => r.reduce((s, i) => s + as[i], 0));
    const fixed = rows.length * CAP + (rows.length - 1) * GAP;
    const inv = A.reduce((s, a) => s + 1 / a, 0);
    const gapTerm = rows.reduce((s, r, k) => s + GAP * (r.length - 1) / A[k], 0);
    const pw = Math.min(W, (H - fixed + gapTerm) / inv);
    const hs = rows.map((r, k) => (pw - GAP * (r.length - 1)) / A[k]);
    if (hs.some(h => h <= 0)) return null;
    const boxes = [];
    rows.forEach((r, k) => r.forEach(i => boxes.push({ i, w: hs[k] * as[i], h: hs[k] })));
    return { kind: 'rows', groups: rows, width: pw, height: hs.reduce((a, b) => a + b, 0) + fixed, boxes };
  }

  // Columns: each column is as tall as the page; the page gets shorter if the columns are too wide together.
  function asCols(as, cols, W, H) {
    const S = cols.map(c => c.reduce((s, i) => s + 1 / as[i], 0));
    const fixedOf = c => c.length * CAP + (c.length - 1) * GAP;
    const inv = S.reduce((s, x) => s + 1 / x, 0);
    const widthAt = h => cols.reduce((s, c, k) => s + (h - fixedOf(c)) / S[k], 0) + GAP * (cols.length - 1);
    let ph = H;
    if (widthAt(H) > W) ph = (W - GAP * (cols.length - 1) + cols.reduce((s, c, k) => s + fixedOf(c) / S[k], 0)) / inv;
    const ws = cols.map((c, k) => (ph - fixedOf(c)) / S[k]);
    if (ws.some(w => w <= 0)) return null;
    const boxes = [];
    cols.forEach((c, k) => c.forEach(i => boxes.push({ i, w: ws[k], h: ws[k] / as[i] })));
    return { kind: 'cols', groups: cols, colWidths: ws, width: ws.reduce((a, b) => a + b, 0) + GAP * (cols.length - 1), height: ph, boxes };
  }

  function score(L, W, H) {
    const page = W * H;
    const areas = L.boxes.map(b => b.w * b.h);
    const fill = areas.reduce((a, b) => a + b, 0) / page;
    const smallest = Math.min(...areas) / page, largest = Math.max(...areas) / page;
    let s = fill;
    if (smallest < 0.07) s -= (0.07 - smallest) * 6;        // no postage stamps
    if (largest / smallest > 5) s -= 0.12;                  // keep sizes in the same family
    if (fill < 0.62) s -= (0.62 - fill) * 1.5;             // no half-empty pages
    return s;
  }

  function bestLayout(as, W, H) {
    let best = null;
    for (const g of splits(as.length, 3)) {
      for (const L of [asRows(as, g, W, H), g.length > 1 ? asCols(as, g, W, H) : null]) {
        if (!L) continue;
        L.score = score(L, W, H);
        if (!best || L.score > best.score) best = L;
      }
    }
    return best;
  }

  // Split a chapter's photos into pages, in order, so pages are well filled and hold about three photos
  // each. With `even`, prefer an even number of pages, so they pair up as facing pages.
  function paginate(as, W, H, even) {
    const n = as.length, PAGE = 0.62, MAX = 4;
    const cost = Array.from({ length: n + 1 }, () => [Infinity, Infinity]);
    const from = Array.from({ length: n + 1 }, () => [null, null]);
    cost[0][0] = 0;
    for (let j = 1; j <= n; j++) {
      for (let k = 1; k <= Math.min(MAX, j); k++) {
        const L = bestLayout(as.slice(j - k, j), W, H);
        if (!L) continue;
        const c = PAGE + (1 - L.score) * k * 0.55 + (k === 4 ? 0.12 : 0);
        for (const p of [0, 1]) {
          const t = cost[j - k][p] + c;
          if (t < cost[j][1 - p]) { cost[j][1 - p] = t; from[j][1 - p] = { i: j - k, p, L }; }
        }
      }
    }
    let p = cost[n][0] <= cost[n][1] ? 0 : 1;
    if (even && cost[n][0] < Infinity) p = 0;
    const pages = [];
    for (let j = n; j > 0;) { const f = from[j][p]; pages.unshift({ start: f.i, layout: f.L }); j = f.i; p = f.p; }
    return pages;
  }

  // Phones: justified rows across the screen (landscapes alone, portraits in pairs).
  function phoneRows(as) {
    const rows = []; let cur = [];
    for (let i = 0; i < as.length; i++) {
      const sum = cur.reduce((s, k) => s + as[k], 0) + as[i];
      if (cur.length && 1 / sum < 0.55) { rows.push(cur); cur = []; }
      cur.push(i);
    }
    if (cur.length) rows.push(cur);
    return rows;
  }

  const config = (gap, cap) => { GAP = gap; CAP = cap; };
  const api = { bestLayout, paginate, phoneRows, config };
  if (typeof module !== 'undefined') module.exports = api; else root.MagLayout = api;
})(this);
