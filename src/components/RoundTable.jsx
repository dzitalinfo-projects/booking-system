export default function RoundTable({ table, enclosure, selected, onToggle }) {
  const total = table.seats.length;
  const left = table.seats.filter((s) => s.status === "available").length;
  const tint = left === 0 ? "t-full" : left === total ? "t-free" : "t-part";

  return (
    <div className={"table-card compact " + tint + (table.is_vip ? " vip" : "")}>
      <div className="tc-head">
        <b>{table.table_no}</b>
        {table.is_vip ? <span className="vip-tag">VIP</span> : null}
      </div>
      <div className="seat-grid">
        {table.seats.map((seat) => {
          const isSel = !!selected[seat.id];
          const cls = seat.status === "booked" ? "booked" : isSel ? "selected" : "available";
          return (
            <button
              key={seat.id}
              className={"seat " + cls}
              disabled={seat.status === "booked"}
              onClick={() => onToggle(seat, table, enclosure)}
              title={`Table ${table.table_no} Seat ${seat.letter} - ₹${seat.price}`}
            >
              {seat.letter}
            </button>
          );
        })}
      </div>
      <div className="left-text">{left === 0 ? "Full" : `${left} left`}</div>
    </div>
  );
}