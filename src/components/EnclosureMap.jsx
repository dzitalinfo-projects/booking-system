import RoundTable from "./RoundTable.jsx";
import { gridCells, LAYOUT } from "../layout.js";

const WHERE = {
  A: { edge: "▲ DANCE FLOOR", note: "Right next to the Dance Floor, left of Captains Enclosure (B). Tables 1 to 7 on the Dance Floor side are VIP." },
  B: { edge: "▲ DANCE FLOOR", note: "Captains Enclosure, right of A, near the Dance Floor." },
  C: { edge: "▲ CENTRAL GARDEN", note: "Left side of the central garden, below A. Enclosure F is slanted below it." },
  D: { edge: "▲ CENTRAL GARDEN", note: "Right side of the central garden, below B, near BAR-4." },
  E: { edge: "◀ ENCLOSURE D      |      NOI(V) BUILDING ▶", note: "One straight column of tables between Enclosure D and the NOI(V) Building. There is a walkway gap after table 4." },
  F: { edge: "▲ ENCLOSURE C", note: "A slanted row below Enclosure C, along the road side. Table 1 is on the left, table 10 is the lowest on the right." },
};

export default function EnclosureMap({ name, tables, selected, onToggle }) {
  const seatsAll = tables.reduce((n, t) => n + t.seats.length, 0);
  const seatsFree = tables.reduce(
    (n, t) => n + t.seats.filter((s) => s.status === "available").length, 0
  );
  const byNo = {};
  tables.forEach((t) => (byNo[t.table_no] = t));
  const where = WHERE[name];
  const isDiag = name === "F";
  const { cells, cols } = gridCells(name);
  const card = (c) => (
    <RoundTable table={byNo[c.no]} enclosure={name} selected={selected} onToggle={onToggle} />
  );

  const STEP_X = 120, STEP_Y = 40;   // F diagonal spacing

  return (
    <div>
      <div className="enc-title">
        Enclosure {name}
        <span>{seatsFree} of {seatsAll} seats available</span>
      </div>
      <p className="where">📍 {where.note}</p>

      <div className="layout-scroll">
        <div className="edge-label">{where.edge}</div>

        {isDiag ? (
          <div className="diag" style={{ width: 9 * STEP_X + 120, height: 9 * STEP_Y + 130 }}>
            {cells.map((c) =>
              byNo[c.no] ? (
                <div key={c.no} className="diag-item"
                     style={{ left: (c.no - 1) * STEP_X, top: (c.no - 1) * STEP_Y }}>
                  {card(c)}
                </div>
              ) : null
            )}
          </div>
        ) : (
          <div className="layout-grid" style={{ gridTemplateColumns: `repeat(${cols}, 112px)` }}>
            {cells.map((c) =>
              byNo[c.no] ? (
                <div key={c.no} style={{ gridRow: c.row, gridColumn: c.col }}>{card(c)}</div>
              ) : null
            )}
            {name === "E" && (
              <div className="walk-gap" style={{ gridRow: 5, gridColumn: 1 }}>walkway</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}