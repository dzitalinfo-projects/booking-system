import { useState, useEffect, useRef } from "react";
import { LAYOUT } from "../layout.js";

const FRAMES = {
  A: { x: 505, y: 345, w: 187, h: 138, lx: 620, ly: 340, bx: 638, by: 476, label: "ENCLOSURE - A" },
  B: { x: 722, y: 322, w: 200, h: 166, lx: 822, ly: 316, bx: 770, by: 477, label: "ENCLOSURE - B (CAPTAINS)" },
  C: { x: 512, y: 520, w: 190, h: 232, lx: 606, ly: 513, bx: 606, by: 764, label: "ENCLOSURE - C" },
  D: { x: 722, y: 520, w: 205, h: 290, lx: 825, ly: 513, bx: 825, by: 826, label: "ENCLOSURE - D" },
  E: { x: 942, y: 395, w: 32, h: 332, lx: 958, ly: 386, bx: 968, by: 742, label: "ENCL - E" },
  F: { x: 0, y: 0, w: 0, h: 0, lx: 596, ly: 806, bx: 470, by: 772, label: "ENCLOSURE - F" },
};

const hex = (cx, cy, r) =>
  [0, 1, 2, 3, 4, 5].map((i) => {
    const a = ((-90 + 60 * i) * Math.PI) / 180;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");

function cellsFor(k) {
  const L = LAYOUT[k];
  const out = [];
  if (L.pts) {
    L.pts.forEach(([x, y], i) => out.push({ no: i + 1, x, y }));
    return out;
  }
  let no = 1;
  L.rows.forEach((r, ri) => {
    const nums = Array.from({ length: r.n }, (_, i) => no + i);
    no += r.n;
    (r.rtl ? nums.slice().reverse() : nums).forEach((num, ci) => {
      out.push({ no: num, x: L.x0 + ((r.off || 0) + ci) * L.dx, y: L.y0 + ri * L.dy });
    });
  });
  return out;
}

const OVERVIEW = [30, 30, 1250, 830];

// zoom box for one enclosure (same aspect ratio as the full map)
function boxFor(k) {
  const f = FRAMES[k];
  const xs = [f.lx - 70, f.bx + 45];
  const ys = [f.ly - 14, f.by + 10];
  if (f.w > 0) { xs.push(f.x, f.x + f.w); ys.push(f.y, f.y + f.h); }
  cellsFor(k).forEach((c) => { xs.push(c.x - 14, c.x + 14); ys.push(c.y - 14, c.y + 14); });
  let x0 = Math.min(...xs) - 12, x1 = Math.max(...xs) + 12;
  let y0 = Math.min(...ys) - 12, y1 = Math.max(...ys) + 12;
  let w = x1 - x0, h = y1 - y0;
  const A = 1250 / 830;
  if (w / h < A) { const nw = h * A; x0 -= (nw - w) / 2; w = nw; }
  else { const nh = w / A; y0 -= (nh - h) / 2; h = nh; }
  return [x0, y0, w, h];
}

// a row of 7 buffet counters
const COUNTERS = ["WATER", "SALADS", "PASTA", "LEBANESE", "ASIAN", "INDIAN", "WATER"];
function CounterRow({ x, y, w }) {
  const cw = w / 7;
  return COUNTERS.map((c, i) => (
    <g key={i}>
      <rect x={x + i * cw} y={y} width={cw} height="14" className="m-box" />
      <text x={x + i * cw + cw / 2} y={y + 9.5} className="m-tiny" textAnchor="middle">{c}</text>
    </g>
  ));
}

export default function VenueMap({ enclosures, active, onPick, selected = {}, onToggle }) {
  const zoomed = !!active;
  const [vb, setVb] = useState(OVERVIEW);
  const vbRef = useRef(OVERVIEW);
  const scrollRef = useRef(null);
  const [openTbl, setOpenTbl] = useState(null);   // { k, no }

  useEffect(() => {
    setOpenTbl(null);
    const from = vbRef.current;
    const to = active ? boxFor(active) : OVERVIEW;
    let raf, t0;
    const step = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / 450);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = from.map((v, i) => v + (to[i] - v) * e);
      vbRef.current = cur;
      setVb(cur);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const sc = scrollRef.current;
    if (sc) sc.scrollLeft = active ? (sc.scrollWidth - sc.clientWidth) / 2 : 0;
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const stat = (k) => {
    const tables = enclosures[k] || [];
    const byNo = {};
    tables.forEach((t) => (byNo[t.table_no] = t));
    const left = tables.reduce((n, t) => n + t.seats.filter((s) => s.status === "available").length, 0);
    return { byNo, left };
  };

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
          
          </>
        ) : (
          "Tap an enclosure on the map to zoom in and choose your table"
        )}
      </div>


      <div className="map-scroll" ref={scrollRef}>
        <svg className={"vmap" + (zoomed ? " zoomed" : "")} viewBox={vb.join(" ")} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grass" cx="40%" cy="35%">
              <stop offset="0%" stopColor="#c9f27a" /><stop offset="100%" stopColor="#2f8f2f" />
            </radialGradient>
            <marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#1f3a7a" />
            </marker>
          </defs>
          <rect x="35" y="35" width="1240" height="820" rx="10" className="m-bg" />

          {/* title + table legend */}
          <text x="760" y="100" className="m-title" textAnchor="middle">OP-TRIDENT NITE 2026 - SEATING PLAN</text>
          <rect x="1128" y="48" width="140" height="95" className="m-box" />
          <text x="1135" y="60" className="m-small">TABLE -</text>
          {[["ENCL-A", "7x5=35 / 38x6=228"], ["ENCL-B", "54x6=324"], ["ENCL-C", "76x6=456"],
            ["ENCL-D", "91x6=546"], ["ENCL-E", "13x6=78"], ["ENCL-F", "10x6=60"]].map(([a, b], i) => (
            <text key={a} x="1135" y={72 + i * 11} className="m-small">{a}  {b}</text>
          ))}
          <text x="1135" y="139" className="m-small bold">TOTAL 289 = 1727</text>

          {/* PUMP HOUSE */}
          <rect x="45" y="48" width="360" height="174" className="m-box" />
          <text x="225" y="130" className="m-text big" textAnchor="middle">PUMP</text>
          <text x="225" y="150" className="m-text big" textAnchor="middle">HOUSE</text>

          {/* DANCE FLOOR + LED screens */}
          <path d="M445 122 V125 A205 205 0 0 0 855 125" className="m-dance" />
          <text x="650" y="250" className="m-dancetext" textAnchor="middle">DANCE FLOOR</text>
          <rect x="490" y="165" width="58" height="16" className="m-box" />
          <text x="519" y="177" className="m-small" textAnchor="middle">LED SCREEN</text>
          <rect x="742" y="165" width="58" height="16" className="m-box" />
          <text x="771" y="177" className="m-small" textAnchor="middle">LED SCREEN</text>
          <text x="458" y="500" className="m-small" textAnchor="middle" transform="rotate(-20 458 500)">LED SCREEN</text>

          {/* GREEN HOUSE dining lounge */}
          <text x="250" y="240" className="m-small bold" textAnchor="middle">GREEN HOUSE - 1</text>
          <rect x="170" y="245" width="155" height="230" className="m-lounge" />
          <CounterRow x={172} y={247} w={151} />
          <CounterRow x={172} y={458} w={151} />
          <rect x="174" y="285" width="14" height="40" className="m-box" />
          <text x="181" y="305" className="m-tiny" textAnchor="middle" transform="rotate(-90 181 305)">DESSERT</text>
          <rect x="174" y="395" width="14" height="40" className="m-box" />
          <text x="181" y="415" className="m-tiny" textAnchor="middle" transform="rotate(-90 181 415)">DESSERT</text>
          {[[225, 292], [262, 292], [208, 322], [243, 322], [278, 322]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="7" className="m-round" />
          ))}
          <text x="255" y="372" className="m-small" textAnchor="middle">PATH WAY TO GO BOTH THE COUNTER</text>
          <line x1="335" y1="303" x2="316" y2="303" className="m-arrow" markerEnd="url(#arr)" />
          <line x1="335" y1="428" x2="316" y2="428" className="m-arrow" markerEnd="url(#arr)" />
          <text x="350" y="300" className="m-small bold">ENTRY</text>
          <text x="350" y="432" className="m-small bold">ENTRY</text>
          <text x="365" y="360" className="m-text red" textAnchor="middle" transform="rotate(-90 365 360)">DINING LOUNGE</text>

          {/* VIP BAR + liquor strip */}
          <text x="443" y="243" className="m-small bold" textAnchor="middle">VIP BAR</text>
          <rect x="418" y="255" width="30" height="205" className="m-box" />
          <text x="433" y="360" className="m-small" textAnchor="middle" transform="rotate(-90 433 360)">LIQUOR / SOFT DRINKS</text>
          {[285, 305, 330, 355, 380].map((y, i) => <circle key={i} cx="433" cy={y} r="4" className="m-round" />)}

          {/* BAR-1 and BAR-4 */}
          <polygon points={hex(892, 230, 30)} className="m-gold" />
          <text x="892" y="234" className="m-small bold" textAnchor="middle">BAR-1</text>
          <polygon points={hex(893, 738, 30)} className="m-gold" />
          <text x="893" y="742" className="m-small bold" textAnchor="middle">BAR-4</text>
          <rect x="510" y="321" width="44" height="14" className="m-box console" />
          <text x="532" y="331" className="m-small blue" textAnchor="middle">CONSOLE</text>

          {/* ROAD + MAIN BUFFET lounge */}
          <text x="118" y="512" className="m-text big" textAnchor="middle">ROAD</text>
          <circle cx="80" cy="490" r="7" className="m-dotg" /><circle cx="172" cy="522" r="7" className="m-dotg" />
          <text x="290" y="574" className="m-text red" textAnchor="middle">DINING LOUNGE</text>
          <rect x="75" y="585" width="240" height="200" className="m-lounge" />
          <CounterRow x={105} y={587} w={205} />
          <CounterRow x={105} y={766} w={205} />
          {[620, 680, 735].map((y) => (
            <g key={y}>
              <rect x="80" y={y} width="16" height="30" className="m-box" />
              <text x="88" y={y + 18} className="m-tiny" textAnchor="middle" transform={`rotate(-90 88 ${y + 18})`}>DESSERT</text>
            </g>
          ))}
          <text x="210" y="680" className="m-small bold" textAnchor="middle">MAIN BUFFET</text>
          <text x="210" y="692" className="m-small bold" textAnchor="middle">COUNTER</text>
          <text x="355" y="700" className="m-text red" textAnchor="middle" transform="rotate(-90 355 700)">DINING LOUNGE</text>
          <rect x="405" y="605" width="30" height="75" className="m-box" />
          <text x="420" y="643" className="m-small" textAnchor="middle" transform="rotate(-90 420 643)">LIQUOR / SOFT DRINKS</text>
          <text x="395" y="580" className="m-small" textAnchor="middle" transform="rotate(-90 395 580)">SNACKS-6</text>
          <rect x="430" y="715" width="30" height="14" className="m-box" /><text x="445" y="725" className="m-small" textAnchor="middle">BAR-4</text>

          {/* centre garden + arrows */}
          <circle cx="706" cy="497" r="38" fill="url(#grass)" stroke="#2f8f2f" />
          <line x1="545" y1="500" x2="545" y2="485" className="m-arrow" markerEnd="url(#arr)" />
          <line x1="640" y1="500" x2="620" y2="500" className="m-arrow" transform="rotate(180 630 500)" markerEnd="url(#arr)" />
          <line x1="712" y1="400" x2="712" y2="385" className="m-arrow" markerEnd="url(#arr)" />

          {/* right side: snacks, bars, NOI */}
          <path d="M990 308 L1035 330 V468 L990 468 Z" className="m-box" />
          <text x="1008" y="390" className="m-small" textAnchor="middle" transform="rotate(-90 1008 390)">SNACKS-1 / BAR-2 / LED SCREEN</text>
          <path d="M990 548 H1095 V610 L990 695 Z" className="m-box" />
          <text x="1035" y="585" className="m-small" textAnchor="middle">BAR-3</text>
          <text x="1010" y="640" className="m-small" textAnchor="middle" transform="rotate(-60 1010 640)">SNACKS-2</text>
          <text x="1035" y="538" className="m-small" textAnchor="middle">LIQUOR / SOFT DRINKS</text>
          <polygon points={hex(1180, 505, 72)} className="m-gold" />
          <text x="1180" y="500" className="m-text big" textAnchor="middle">NOI(V)</text>
          <text x="1180" y="520" className="m-text big" textAnchor="middle">BUILDING</text>
          <path d="M1060 130 Q1190 300 1170 500 Q1150 720 900 830" className="m-line" />
          <text x="960" y="810" className="m-small" textAnchor="middle" transform="rotate(-35 960 810)">SNACKS-3</text>
          <rect x="560" y="822" width="40" height="13" className="m-box" /><text x="580" y="832" className="m-small" textAnchor="middle">SNACKS-5</text>
          <rect x="625" y="826" width="30" height="13" className="m-box" /><text x="640" y="836" className="m-small" textAnchor="middle">BAR-5</text>
          <text x="760" y="855" className="m-small" textAnchor="middle">SNACKS-4</text>

          {/* enclosures */}
          {Object.keys(LAYOUT).map((k) => {
            const f = FRAMES[k];
            const { byNo, left } = stat(k);
            const L = LAYOUT[k];
            const r = L.h / 2 + 0.5;
            const isActive = active === k;
            const dim = zoomed && !isActive;
            return (
              <g key={k} className={"m-enc" + (isActive ? " active" : "")}
                 style={{ opacity: dim ? 0.18 : 1, pointerEvents: dim ? "none" : "auto", transition: "opacity .3s" }}>
                {f.w > 0 && (
                  <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="6" className="m-frame"
                        onClick={() => !zoomed && onPick(k)} />
                )}
                <text x={f.lx} y={f.ly} className="m-label" textAnchor="middle"
                transform={k === "F" ? `rotate(18 ${f.lx} ${f.ly})` : undefined}>{f.label}</text>
                {cellsFor(k).map((c) => {
                  const t = byNo[c.no];
                  let cls = "none", mine = 0;
                  if (t) {
                    const free = t.seats.filter((s) => s.status === "available").length;
                    cls = free === 0 ? "red" : free === t.seats.length ? "green" : "orange";
                    mine = t.seats.filter((s) => selected[s.id]).length;
                  }
                  const click = () => (zoomed ? t && setOpenTbl({ k, no: c.no }) : onPick(k));
                  return (
                    <g key={c.no} onClick={click}
                       className={"m-tbl " + cls + (t && t.is_vip ? " vip" : "") + (mine ? " sel" : "")}>
                    
                      <circle cx={c.x} cy={c.y} r={r} />

                      <text x={c.x} y={c.y + r * 0.38} textAnchor="middle" style={{ fontSize: r * 1.15 }}>{c.no}</text>
                    </g>
                  );
                })}
                <g onClick={() => onPick(k)} className="m-badge">
                <rect x={f.bx - 37} y={f.by - 10} width="74" height="16" rx="8" />
                  <text x={f.bx} y={f.by + 2} textAnchor="middle">{k}: {left} left</text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {openTbl && (
        <SeatPicker
          table={(enclosures[openTbl.k] || []).find((t) => t.table_no === openTbl.no)}
          enclosure={openTbl.k}
          selected={selected}
          onToggle={onToggle}
          onClose={() => setOpenTbl(null)}
        />
      )}
    </div>
  );
}

function SeatPicker({ table, enclosure, selected, onToggle, onClose }) {
  if (!table) return null;
  const free = table.seats.filter((s) => s.status === "available");
  const left = free.length;
  const price = table.seats[0]?.price;
  const R = 84;
  const addAll = () => free.forEach((s) => { if (!selected[s.id]) onToggle(s, table, enclosure); });

  return (
    <div className="sp-back" onClick={onClose}>
      <div className="sp-box" onClick={(e) => e.stopPropagation()}>
        <button className="sp-x" onClick={onClose}>✕</button>
        <h3>
          Enclosure {enclosure} · Table {table.table_no}{" "}
          {table.is_vip ? <span className="vip-tag">VIP</span> : null}
        </h3>
        <p className="sp-sub">
          {left === 0 ? "Fully booked" : `${left} of ${table.seats.length} seats available`}
          {price ? ` · ₹${price} / seat` : ""}
        </p>
        <div className="sp-ring">
          <div className="sp-center">{table.table_no}</div>
          {table.seats.map((s, i) => {
            const a = ((-90 + (360 / table.seats.length) * i) * Math.PI) / 180;
            const cls = s.status === "booked" ? "booked" : selected[s.id] ? "selected" : "available";
            return (
              <button key={s.id} className={"sp-seat " + cls} disabled={s.status === "booked"}
                style={{ left: `calc(50% + ${R * Math.cos(a)}px)`, top: `calc(50% + ${R * Math.sin(a)}px)` }}
                onClick={() => onToggle(s, table, enclosure)}>
                {s.letter}
              </button>
            );
          })}
        </div>
        <div className="sp-actions">
          <button className="sp-btn ghost" onClick={addAll} disabled={left === 0}>Select all available</button>
          <button className="sp-btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}