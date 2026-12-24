export default function BookingBar({
  items,
  people,
  setPerson,
  memberPrice,
  guestPrice,
  memberChildPrice = 900,
  guestChildPrice = 2200,
  name,
  phone,
  setName,
  setPhone,
  onSubmit,
  onClear,
  loading,
}) {
  if (items.length === 0) return null;

  const priceOf = (id) => {
    const t = people[id]?.type;
    if (t === "member") return Number(memberPrice) || 0;
    if (t === "member_child") return Number(memberChildPrice) || 0;
    if (t === "guest") return Number(guestPrice) || 0;
    if (t === "guest_child") return Number(guestChildPrice) || 0;
    return 0;
  };
  const total = items.reduce((n, s) => n + priceOf(s.id), 0);

  return (
    <div className="booking-bar">
      <div className="bar-top">
        <div className="bar-seats">
          <b>
            {items.length} seat{items.length > 1 ? "s" : ""} selected
          </b>
        </div>
        <button className="link-btn" onClick={onClear}>
          Clear
        </button>
      </div>

      {/* one row of details per selected seat */}
      <div className="bar-people">
        {items.map((s, i) => (
          <div key={s.id} className="person-row">
            <b>{s.label}</b>
            <input
              placeholder="Name"
              value={people[s.id]?.name || ""}
              onChange={(e) => setPerson(s.id, "name", e.target.value)}
            />
            <input
              placeholder={i === 0 ? "Mobile * (booking contact)" : "Mobile (optional)"}
              inputMode="numeric"
              maxLength={10}
              value={people[s.id]?.phone || ""}
              onChange={(e) => setPerson(s.id, "phone", e.target.value.replace(/\D/g, ""))}
            />
            <select
              value={people[s.id]?.type || ""}
              onChange={(e) => setPerson(s.id, "type", e.target.value)}
            >
              <option value="">Select type</option>
              <option value="member">Member ₹{memberPrice}</option>
              <option value="member_child">Member Child ₹{memberChildPrice}</option>
              <option value="guest">Guest ₹{guestPrice}</option>
              <option value="guest_child">Guest Child ₹{guestChildPrice}</option>
            </select>
            {(people[s.id]?.type === "member" || people[s.id]?.type === "member_child") && (
              <input
                placeholder="Member code *"
                value={people[s.id]?.member_code || ""}
                onChange={(e) => setPerson(s.id, "member_code", e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="bar-form">
        <button className="submit-btn" disabled={loading} onClick={onSubmit}>
          {loading ? "Booking..." : `Submit Booking · ₹${total}`}
        </button>
      </div>
    </div>
  );
}