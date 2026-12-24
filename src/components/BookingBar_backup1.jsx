export default function BookingBar({ items, name, phone, setName, setPhone, onSubmit, onClear, loading }) {
  const total = items.reduce((n, s) => n + s.price, 0);
  if (items.length === 0) return null;

  return (
    <div className="booking-bar">
      <div className="bar-top">
        <div className="bar-seats">
          <b>{items.length} seat{items.length > 1 ? "s" : ""}:</b>{" "}
          {items.map((s) => s.label).join(", ")}
        </div>
        <button className="link-btn" onClick={onClear}>Clear</button>
      </div>
      <div className="bar-form">
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <input
          placeholder="Phone (10 digits)" value={phone} inputMode="numeric" maxLength={10}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
        />
        <button className="submit-btn" disabled={loading} onClick={onSubmit}>
          {loading ? "Booking..." : `Submit Booking · ₹${total}`}
        </button>
      </div>
    </div>
  );
}