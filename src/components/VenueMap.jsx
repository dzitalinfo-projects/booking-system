import { LAYOUT, gridCells } from "../layout.js";

/* ---------- home map: laid out like the PDF seating plan ----------
   Dance floor (top)
   A | B   E (right strip, beside B and D)
   ( garden )
   C | D
   F (diagonal strip under C)
*/
const PAD = 14, CELL_W = 24, CELL_H = 22, TR = 9;   // table spacing + radius on the home map
const GAP_X = 40, GAP_Y = 76, GAP_E = 26;           // gaps between blocks
const DY = 76;                                      // space reserved for the dance-floor strip on top
const FR = 7.5, FPAD = 10, FSLOPE = 0.33;           // enclosure F (small diagonal strip)

function buildHome() {
  const g = {};
  ["A", "B", "C", "D", "E"].forEach((k) => {
    const cells = gridCells(k).cells;
    let rowOf = (c) => c.row;
    if (k === "E") {
      // E = 4 tables, walkway gap, then the rest. Make sure the gap row exists.
      const maxR = Math.max(...cells.map((c) => c.row));
      const used0 = new Set(cells.map((c) => c.row));
      let hasGap = false;
      for (let r = 1; r <= maxR; r++) if (!used0.has(r)) hasGap = true;
      if (!hasGap) rowOf = (c) => (c.row > 4 ? c.row + 1 : c.row);
    }
    const cols = Math.max(...cells.map((c) => c.col));
    const rows = Math.max(...cells.map(rowOf));
    const used = new Set(cells.map(rowOf));
    let gapRow = 5;
    for (let r = 1; r <= rows; r++) if (!used.has(r)) { gapRow = r; break; }
    g[k] = { cells, rowOf, cols, rows, gapRow, w: cols * CELL_W + 2 * PAD, h: rows * CELL_H + 2 * PAD };
  });

  const leftW = Math.max(g.A.w, g.C.w);
  const rightW = Math.max(g.B.w, g.D.w);
  const xL = 0;
  const xR = leftW + GAP_X;
  const xE = xR + rightW + GAP_E;

  const y1 = 30;
  const row1H = Math.max(g.A.h, g.B.h);
  const y2 = y1 + row1H + GAP_Y;
  const row2H = Math.max(g.C.h, g.D.h);

  const gx = leftW + GAP_X / 2;            // central garden centre
  const gy = y1 + row1H + GAP_Y / 2;

  const OV = {
    A: { x: xL + (leftW - g.A.w) / 2, y: y1, w: g.A.w, h: g.A.h, label: "ENCLOSURE - A" },
    B: { x: xR + (rightW - g.B.w) / 2, y: y1, w: g.B.w, h: g.B.h, label: "ENCLOSURE - B (CAPTAINS)" },
    C: { x: xL + (leftW - g.C.w) / 2, y: y2, w: g.C.w, h: g.C.h, label: "ENCLOSURE - C" },
    D: { x: xR + (rightW - g.D.w) / 2, y: y2, w: g.D.w, h: g.D.h, label: "ENCLOSURE - D" },
    // E: walkway gap sits level with the road between the two rows
    E: { x: xE, y: gy - PAD - (g.E.gapRow - 0.5) * CELL_H, w: g.E.w, h: g.E.h, label: "ENCL - E" },
  };

  // F: small diagonal strip right under C
  const nF = LAYOUT.F && LAYOUT.F.pts ? LAYOUT.F.pts.length : 10;
  const fw = OV.C.w;
  const fStep = (fw - 2 * FPAD - 2 * FR) / Math.max(1, nF - 1);
  const fh = fStep * FSLOPE * (nF - 1) + 2 * FPAD + 2 * FR + 8;
  OV.F = { x: OV.C.x, y: OV.C.y + OV.C.h + 40, w: fw, h: fh, label: "ENCLOSURE - F" };

  // table centres (absolute, before the DY shift)
  const cells = {};
  ["A", "B", "C", "D", "E"].forEach((k) => {
    const f = OV[k];
    const { cells: cs, rowOf } = g[k];
    cells[k] = cs.map((c) => ({
      no: c.no,
      key: (c.vip ? "V" : "") + c.no,
      x: f.x + PAD + (c.col - 1) * CELL_W + CELL_W / 2,
      y: f.y + PAD + (rowOf(c) - 1) * CELL_H + CELL_H / 2,
    }));
  });
  cells.F = Array.from({ length: nF }, (_, i) => ({
    no: i + 1,
    x: OV.F.x + FPAD + FR + i * fStep,
    y: OV.F.y + FPAD + FR + i * fStep * FSLOPE,
  }));

  const W = xE + g.E.w;
  const bottom = Math.max(y2 + row2H, OV.F.y + OV.F.h, OV.E.y + OV.E.h) + 8;
  return { OV, cells, W, H: DY + bottom + 12, gx, gy };
}

const HOME = buildHome();
const OV = HOME.OV;
const FRAMES = OV;   // labels used by the detail sheet and breadcrumb

const EDGE = {
  A: "▲ DANCE FLOOR",
  B: "▲ DANCE FLOOR",
  C: "▲ CENTRAL GARDEN",
  D: "▲ CENTRAL GARDEN",
  E: "◀ ENCLOSURE D  |  NOI(V) BUILDING ▶",
  F: "▲ ENCLOSURE C",
};

/* ---------- detail sheet (like the PDF enclosure sheet) ---------- */
const CW = 56;   // one table cell width (height is calculated inside EnclosureSheet)

function EnclosureSheet({ k, tables, selected, onToggle }) {
  const byNo = {};
  tables.forEach((t) => (byNo[(t.is_vip ? "V" : "") + t.table_no] = t));
  const seatsAll = tables.reduce((n, t) => n + t.seats.length, 0);
  const seatsFree = tables.reduce((n, t) => n + t.seats.filter((s) => s.status === "available").length, 0);
  const maxSeats = Math.max(6, ...tables.map((t) => t.seats.length));
  const CH = 34 + Math.ceil(maxSeats / 2) * 16 + 24;   // circle + seat rows + "left" text

  const { cells } = gridCells(k);
  const pos = cells.map((c) =>
    k === "F"
      ? { no: c.no, key: String(c.no), x: (c.no - 1) * 60, y: (c.no - 1) * 24 }
      : { no: c.no, key: (c.vip ? "V" : "") + c.no, x: (c.col - 1) * CW,
          y: (c.row - 1) * CH + (k === "A" && !c.vip ? 14 : 0) }   // small gap under the VIP row
  );
  const W = Math.max(...pos.map((p) => p.x)) + CW + 8;
  const H = Math.max(...pos.map((p) => p.y)) + CH + 8;

  return (
    <div>
      <div className="enc-title">
        {FRAMES[k].label}
        <span>{seatsFree} of {seatsAll} seats available</span>
      </div>
      <div className="edge-label">{EDGE[k]}</div>
      <div className="sh-legend">
        <span><i className="sw yellow" /> Partly booked</span>
        <span><i className="sw orange" /> Selected by you</span>
        <span><i className="sw red" /> Booked</span>
        <span><i className="sw vip" /> VIP table</span>
      </div>
      <svg viewBox={`0 0 ${W + 20} ${H + 20}`}
           style={{ width: "100%", minWidth: W * 1.4, maxWidth: W * 2.2, display: "block", margin: "0 auto" }}>
        <rect x="2" y="2" width={W + 16} height={H + 16} rx="10" className="sh-frame" />
        <g transform="translate(10,10)">
          {k === "E" && (
            <text x={CW / 2} y={4 * CH + 44} textAnchor="middle" className="sh-gap">WALKWAY</text>
          )}
          {pos.map((p) => {
            const t = byNo[p.key];
            if (!t) return null;
            const free = t.seats.filter((s) => s.status === "available");
            const mine = t.seats.filter((s) => selected[s.id]).length;
            const cls = free.length === 0 ? "red"
              : mine > 0 ? "orange"
              : free.length < t.seats.length ? "yellow"
              : "green";
            const cx = p.x + CW / 2;
            const top = p.y + 4;
            const by = top + 30 + Math.ceil(t.seats.length / 2) * 16;   // y position of the badge
            const toggleTable = () => {
              const allSel = free.length > 0 && free.every((s) => selected[s.id]);
              free.forEach((s) => { if (allSel ? selected[s.id] : !selected[s.id]) onToggle(s, t, k); });
            };
            return (
              <g key={p.key} className={"sh-tbl " + cls + (t.is_vip ? " vip" : "")}>
                <g onClick={toggleTable} style={{ cursor: free.length ? "pointer" : "not-allowed" }}>
                  <circle cx={cx} cy={top + 12} r="12" />
                  <text x={cx} y={top + 16} textAnchor="middle" className="sh-no">{p.key}</text>
                </g>
                {t.seats.map((s, i) => {
                  const sx = cx - 21.5 + (i % 2) * 23;
                  const sy = top + 30 + Math.floor(i / 2) * 16;
                  const st = s.status === "booked" ? "booked" : selected[s.id] ? "selected" : "available";
                  return (
                    <g key={s.id} className={"sh-seat " + st}
                       onClick={() => st !== "booked" && onToggle(s, t, k)}>
                      <title>{`Table ${p.key} Seat ${s.letter}`}</title>
                      <rect x={sx} y={sy} width="20" height="13" rx="3" />
                      <text x={sx + 10} y={sy + 9.5} textAnchor="middle">
                        {st === "booked" ? "✕" : st === "selected" ? "✓" : s.letter}
                      </text>
                    </g>
                  );
                })}
              <g className="sh-badge">
                <rect x={cx - 22} y={by + 2} width="44" height="14" rx="7" />
                <text x={cx} y={by + 12} textAnchor="middle">
                  {free.length === 0 ? "Full" : `${free.length} left`}
                </text>
              </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

/* ---------- main component ---------- */
export default function VenueMap({ enclosures, active, onPick, selected = {}, onToggle }) {
  const stat = (k) => {
    const tables = enclosures[k] || [];
    const byNo = {};
    tables.forEach((t) => (byNo[(t.is_vip ? "V" : "") + t.table_no] = t));
    const left = tables.reduce((n, t) => n + t.seats.filter((s) => s.status === "available").length, 0);
    return { byNo, left };
  };

  const { W, H, gx, gy } = HOME;

  return (
    <div className="vm-wrap">
      <div className="vm-nav">
        <button className={"vm-chip" + (!active ? " on" : "")} onClick={() => onPick("")}>🗺 Full Map</button>
        {Object.keys(LAYOUT).map((k) => (
          <button key={k} className={"vm-chip" + (active === k ? " on" : "")} onClick={() => onPick(k)}>{k}</button>
        ))}
      </div>
      <div className="vm-crumb">
        {active ? (
          <>
            <button className="vm-back" onClick={() => onPick("")}>← Full Map</button>
            {" › "}<b>{FRAMES[active].label}</b>{" · tap seats to select"}
          </>
        ) : (
          "Tap an enclosure on the map to see its tables and seats"
        )}
      </div>

      {active ? (
        <div className="sheet-wrap">
          <EnclosureSheet k={active} tables={enclosures[active] || []} selected={selected} onToggle={onToggle} />
        </div>
      ) : (
        <div className="map-scroll clean-wrap">
          <svg className="vmap clean" viewBox={`-24 -12 ${W + 48} ${H + 24}`} xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="grass" cx="40%" cy="35%">
                <stop offset="0%" stopColor="#c9f27a" /><stop offset="100%" stopColor="#2f8f2f" />
              </radialGradient>
            </defs>
            <rect x="-18" y="-6" width={W + 36} height={H + 12} rx="14" className="m-bg" />

            {/* dance floor strip + LED screens (top) */}
            <g>
              <rect x="0" y="0" width={W} height="56" rx="10" className="m-dance" />
              <rect x="12" y="8" width="64" height="16" className="m-box" />
              <text x="44" y="19.5" className="m-small" textAnchor="middle">LED SCREEN</text>
              <rect x={W - 76} y="8" width="64" height="16" className="m-box" />
              <text x={W - 44} y="19.5" className="m-small" textAnchor="middle">LED SCREEN</text>
              <text x={W / 2} y="40" className="m-dancetext" textAnchor="middle" style={{ fontSize: 18 }}>DANCE FLOOR</text>
            </g>

            {/* everything else sits below the strip */}
            <g transform={`translate(0,${DY})`}>
              {/* centre garden (between A/B and C/D) */}
              <circle cx={gx} cy={gy} r="30" fill="url(#grass)" stroke="#2f8f2f" />

              {/* enclosures */}
              {Object.keys(OV).map((k) => {
                const f = OV[k];
                const { byNo, left } = stat(k);
                const mid = f.x + f.w / 2;
                const r = k === "F" ? FR : TR;
                return (
                  <g key={k} className="m-enc" onClick={() => onPick(k)} style={{ cursor: "pointer" }}>
                    <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="8" className="m-frame" />
                    <text x={mid} y={f.y - 8} className="m-label" textAnchor="middle">{f.label}</text>
                    {HOME.cells[k].map((c) => {
                      const t = byNo[c.key ?? c.no];
                      let cls = "none";
                      let note = "";
                      if (t) {
                        const free = t.seats.filter((s) => s.status === "available").length;
                        const mine = t.seats.filter((s) => selected[s.id]).length;
                        cls = free === 0 ? "red"
                          : mine > 0 ? "orange"
                          : free < t.seats.length ? "yellow"
                          : "green";
                        note = free === 0 ? "Full" : `${free} seats left`;
                      }
                      return (
                        <g key={c.key ?? c.no} className={"m-tbl " + cls + (t && t.is_vip ? " vip" : "")}>
                          {note && <title>{`Table ${c.key ?? c.no}: ${note}`}</title>}
                          <circle cx={c.x} cy={c.y} r={r} />
                          <text x={c.x} y={c.y + (k === "F" ? 3 : 3.4)} textAnchor="middle"
                                style={{ fontSize: k === "F" ? 8.5 : 9.5 }}>{c.key ?? c.no}</text>
                        </g>
                      );
                    })}
                    <g className="m-badge">
                      <rect x={mid - 34} y={f.y + f.h - 8} width="68" height="16" rx="8" />
                      <text x={mid} y={f.y + f.h + 3.5} textAnchor="middle">{left} left</text>
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}