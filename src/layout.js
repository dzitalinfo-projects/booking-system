// Table arrangement copied from the seating plan.
// Each row: n = tables in that row, rtl = numbers run right-to-left, off = empty columns at the start,
// vip = the row is part of the VIP block (numbered V1-V7 separately from the regular tables)
export const LAYOUT = {
  // A: VIP block first (7 tables, 5 seats each, shown as V1-V7),
  // then 45 regular tables (6 seats each) = 5 rows x 7 (1-35) + 2 rows x 5 (36-45).
  // All rows run left to right, so numbers go 1,2,3...
  A: { x0: 524, y0: 368, dx: 26.5, dy: 15.5, w: 22, h: 12,
       rows: [{ n: 7, vip: 1 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 5 }, { n: 5 }] },
  B: { x0: 742, y0: 343, dx: 25.5, dy: 16.5, w: 21, h: 12,
       rows: [{ n: 6 }, { n: 6, rtl: 1 }, { n: 6 }, { n: 7, rtl: 1 }, { n: 7 }, { n: 7, rtl: 1 },
              { n: 6, off: 1 }, { n: 5, off: 2 }, { n: 4, off: 3 }] },
  C: { x0: 521, y0: 538, dx: 26, dy: 18.2, w: 22, h: 13,
       rows: [{ n: 5 }, { n: 5 }, { n: 6 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 7 }, { n: 7 },
              { n: 7 }, { n: 6, off: 1 }, { n: 5, off: 2 }] },
  D: { x0: 732, y0: 540, dx: 25.5, dy: 17.7, w: 21, h: 13,
       rows: [{ n: 6, off: 2 }, { n: 6, off: 2 }, { n: 8 }, { n: 8 }, { n: 8 }, { n: 8 }, { n: 8 }, { n: 8 },
              { n: 6 }, { n: 5 }, { n: 5 }, { n: 5 }, { n: 5 }, { n: 5 }] },
  E: { w: 22, h: 13, pts: [[958, 410], [958, 430], [958, 450], [958, 470], [958, 548], [958, 567], [958, 587],
                           [958, 607], [958, 627], [958, 647], [958, 667], [958, 687], [958, 707]], column: true },
  F: { w: 16, h: 12, pts: Array.from({ length: 10 }, (_, i) => [517 + i * 17.2, 761 + i * 5.7]) },
};

// Returns [{no, vip, row, col}] and the number of columns, for the detail screen hai
export function gridCells(k) {
  const L = LAYOUT[k];
  const cells = [];
  let cols = 1;
  if (L.pts) {
    L.pts.forEach((_, i) => {
      if (L.column) {
        // E: one table after another, with a passage gap after table 4 (like the plan)
        cells.push({ no: i + 1, row: i < 4 ? i + 1 : i + 2, col: 1 });
      } else {
        cells.push({ no: i + 1, row: 1, col: i + 1 });
        cols = i + 1;
      }
    });
    return { cells, cols };
  }
  // VIP rows and regular rows have separate counters (V1-V7, then 1-45)
  let no = 1, vipNo = 1;
  L.rows.forEach((r, ri) => {
    const start = r.vip ? vipNo : no;
    const nums = Array.from({ length: r.n }, (_, i) => start + i);
    if (r.vip) vipNo += r.n; else no += r.n;
    (r.rtl ? nums.slice().reverse() : nums).forEach((num, ci) => {
      const col = (r.off || 0) + ci + 1;
      cells.push({ no: num, vip: !!r.vip, row: ri + 1, col });
      if (col > cols) cols = col;
    });
  });
  return { cells, cols };
}
