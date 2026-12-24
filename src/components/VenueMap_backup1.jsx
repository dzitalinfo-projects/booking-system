export default function VenueMap({ enclosures, active, onPick }) {
  const info = (k) => {
    const tables = enclosures[k] || [];
    const all = tables.reduce((n, t) => n + t.seats.length, 0);
    const left = tables.reduce((n, t) => n + t.seats.filter((s) => s.status === "available").length, 0);
    const color = left === 0 ? "red" : left / all < 0.3 ? "orange" : "green";
    return { left, all, color, pct: all ? Math.round((left / all) * 100) : 0 };
  };

  const Enc = ({ k, area, label }) => {
    const i = info(k);
    return (
      <button
        className={`vm-enc ${i.color}` + (active === k ? " active" : "")}
        style={{ gridArea: area }}
        onClick={() => onPick(k)}
      >
        <small>{label}</small>
        <b>{k}</b>
        <span>{i.left === 0 ? "Full" : `${i.left} left`}</span>
        <i className="bar"><u style={{ width: i.pct + "%" }} /></i>
      </button>
    );
  };

  return (
    <div className="venue-map">
      <div className="vm-block pump" style={{ gridArea: "pump" }}>Pump House</div>
      <div className="vm-block dance" style={{ gridArea: "dance" }}>DANCE FLOOR</div>
      <div className="vm-block dining" style={{ gridArea: "dine" }}>Dining<br />Lounge</div>
      <Enc k="A" area="a" label="Enclosure" />
      <Enc k="B" area="b" label="Captains" />
      <Enc k="C" area="c" label="Enclosure" />
      <Enc k="D" area="d" label="Enclosure" />
      <Enc k="E" area="e" label="Encl." />
      <Enc k="F" area="f" label="Enclosure" />
      <div className="vm-block bar" style={{ gridArea: "bar" }}>Bar / Snacks</div>
      <div className="vm-block noi" style={{ gridArea: "noi" }}>NOI(V)<br />Building</div>
    </div>
  );
}