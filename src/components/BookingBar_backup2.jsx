export default function BookingBar({
  items, people, setPerson, memberPrice, guestPrice,
  name, phone, setName, setPhone, onSubmit, onClear, loading,
}) {
  if (items.length === 0) return null;

  const priceOf = (id) => {
    const t = people[id]?.type;
    return t === "member" ? memberPrice : t === "guest" ? guestPrice : 0;
  };
  const total = items.reduce((n, s) => n + priceOf(s.id), 0);

  return (
    <div className="booking-bar">
      <div className="bar-top">
        <div className="bar-seats"><b>{items.length} seat{items.length > 1 ? "s" : ""} selected</b></div>
        <button className="link-btn" onClick={onClear}>Clear</button>
      </div>

      {/* one row of details per selected seat */}
      <div className="bar-people">
        {items.map((s) => (
          <div key={s.id} className="person-row">
            <b>{s.label}</b>
            <input placeholder="Name" value={people[s.id]?.name || ""}
                   onChange={(e) => setPerson(s.id, "name", e.target.value)} />
            <input placeholder="Mobile (optional)" inputMode="numeric" maxLength={10}
                   value={people[s.id]?.phone || ""}
                   onChange={(e) => setPerson(s.id, "phone", e.target.value.replace(/\D/g, ""))} />
            <select value={people[s.id]?.type || ""} onChange={(e) => setPerson(s.id, "type", e.target.value)}>
              <option value="">Member / Guest</option>
              <option value="member">Member ₹{memberPrice}</option>
              <option value="guest">Guest ₹{guestPrice}</option>
            </select>
            {people[s.id]?.type === "member" && (
              <input placeholder="Member code *" value={people[s.id]?.member_code || ""}
                     onChange={(e) => setPerson(s.id, "member_code", e.target.value)} />
            )}
          </div>
        ))}
      </div>

      <div className="bar-form">
        <input placeholder="Your name (booker)" value={name} onChange={(e) => setName(e.target.value)} />
        <input
          placeholder="Your phone (10 digits)" value={phone} inputMode="numeric" maxLength={10}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
        />
        <button className="submit-btn" disabled={loading} onClick={onSubmit}>
          {loading ? "Booking..." : `Submit Booking · ₹${total}`}
        </button>
      </div>
    </div>
  );
}