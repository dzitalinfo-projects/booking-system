const SIZE = 132;      // table box size
const SEAT = 26;       // seat circle size
const RADIUS = 50;     // distance of seats from centre

export default function RoundTable({ table, enclosure, selected, onToggle }) {
  const total = table.seats.length;
  const left = table.seats.filter((s) => s.status === "available").length;
  const c = SIZE / 2;

  return (
    <div className={"table-card" + (table.is_vip ? " vip" : "")}>
      <div className="round" style={{ width: SIZE, height: SIZE }}>
        <div className="table-center">
          <b>{table.table_no}</b>
          {table.is_vip ? <small>VIP</small> : null}
        </div>

        {table.seats.map((seat, i) => {
          const angle = (2 * Math.PI * i) / total - Math.PI / 2;
          const x = c + RADIUS * Math.cos(angle) - SEAT / 2;
          const y = c + RADIUS * Math.sin(angle) - SEAT / 2;
          const isSel = !!selected[seat.id];
          const cls = seat.status === "booked" ? "booked" : isSel ? "selected" : "available";
          return (
            <button
              key={seat.id}
              className={"seat " + cls}
              style={{ left: x, top: y, width: SEAT, height: SEAT }}
              disabled={seat.status === "booked"}
              onClick={() => onToggle(seat, table, enclosure)}
              title={`Table ${table.table_no} Seat ${seat.letter} - ₹${seat.price}`}
            >
              {seat.letter}
            </button>
          );
        })}
      </div>
      <div className={"left-text" + (left === 0 ? " full" : "")}>
        {left === 0 ? "Full" : `${left} seat${left > 1 ? "s" : ""} left`}
      </div>
    </div>
  );
}