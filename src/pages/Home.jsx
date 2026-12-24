import { useEffect, useState, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { API_BASE } from "../config.js";

import BookingBar from "../components/BookingBar.jsx";
import VenueMap from "../components/VenueMap.jsx";

export default function Home() {
  const nav = useNavigate();
  const location = useLocation();
  const fromAdmin = !!location.state?.fromAdmin && !!localStorage.getItem("admin_token");
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("");   // "" = full map
  const [selected, setSelected] = useState({});   // seatId -> {id,label,price}
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [people, setPeople] = useState({});   // seatId -> { name, phone, type, member_code }
  const setPerson = (id, field, value) =>
    setPeople((p) => ({
      ...p,
      [id]: { name: "", phone: "", type: "", member_code: "", ...(p[id] || {}), [field]: value },
    }));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [popup, setPopup] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [printPass, setPrintPass] = useState("");
  const [passErr, setPassErr] = useState("");

  const mapRef = useRef(null);
  const pickEnclosure = (k) => {
    setTab(k);
    setTimeout(() => mapRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const load = () => {
    fetch(`${API_BASE}/api.php?action=enclosures`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("Cannot connect to server"));
  };
  useEffect(load, []);

  const toggle = (seat, table, enc) => {
    setSelected((prev) => {
      const copy = { ...prev };
      if (copy[seat.id]) delete copy[seat.id];
      else {
        if (Object.keys(copy).length >= 30) {
          setPopup("Maximum 30 seats per booking");
          return prev;
        }
        copy[seat.id] = {
          id: seat.id,
          label: `${enc}-${table.is_vip ? "V" : ""}${table.table_no}${seat.letter}`,
          price: 0,
        };
      }
      return copy;
    });
  };

  // step 1: check the form, then ask for the print password
  const submit = () => {
    const ids = Object.keys(selected).map(Number);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const p = people[id] || {};
      const lbl = selected[id].label;
      if (!(p.name || "").trim()) return setPopup(`Please enter name for seat ${lbl}`);
      if (!p.type) return setPopup(`Please select Member, Member Child, Guest, or Guest Child for seat ${lbl}`);
      if ((p.type === "member" || p.type === "member_child") && !(p.member_code || "").trim())
        return setPopup(`Please enter member code for seat ${lbl}`);
      if (i === 0 && (p.phone || "").length !== 10)
        return setPopup(`Please enter a 10 digit mobile number for seat ${lbl}. This is the booking contact number.`);
      if (p.phone && p.phone.length !== 10)
        return setPopup(`Mobile number for seat ${lbl} must be 10 digits (you entered ${p.phone.length}).`);
    }
    if (ids.length === 0) return;
    setPrintPass("");
    setPassErr("");
    setShowPass(true);
  };

  // step 2: send booking with the password
  const confirmBooking = async () => {
    const ids = Object.keys(selected).map(Number);
    const first = people[ids[0]];
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api.php?action=book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: first.name.trim(),
          phone: first.phone,
          seat_ids: ids,
          print_password: printPass,
          guests: ids.map((id) => ({
            seat_id: id,
            name: people[id].name.trim(),
            phone: people[id].phone || "",
            type: people[id].type,
            member_code:
              people[id].type === "member" || people[id].type === "member_child"
                ? (people[id].member_code || "").trim()
                : "",
          })),
        }),
      });
      const j = await res.json();
      if (j.success) {
        setShowPass(false);
        nav(`/invoice/${j.booking_id}${fromAdmin ? "?admin=1" : ""}`);
      } else if (j.code === "bad_password") {
        setPassErr("Wrong password. Booking NOT saved.");
      } else {
        setShowPass(false);
        setPopup(j.error || "Booking failed");
        setSelected({});
        load();
      }
    } catch {
      setShowPass(false);
      setPopup("Server error. Please try again.");
    }
    setLoading(false);
  };

  if (error) return <div className="center-msg">{error}</div>;
  if (!data) return <div className="center-msg">Loading...</div>;

  const items = Object.values(selected);

  return (
    <div className="page">
      {fromAdmin && (
        <div className="admin-back">
          <Link to="/admin/reports">← Reports</Link>
          <Link to="/admin/settings">Settings</Link>
        </div>
      )}
      <header className="top">
        <h1>{data.event_name}</h1>
        <div className="date-chip">📅 5 December 2026</div>
      </header>

      <div className="legend">
        <span><i className="dot available" /> Available</span>
        <span><i className="dot yellow" /> Partly booked</span>
        <span><i className="dot selected" /> Selected</span>
        <span><i className="dot booked" /> Full</span>
      </div>
      <div ref={mapRef}>
        <VenueMap
          enclosures={data.enclosures}
          active={tab}
          onPick={pickEnclosure}
          selected={selected}
          onToggle={toggle}
        />
      </div>
      <BookingBar
        items={items}
        people={people}
        setPerson={setPerson}
        memberPrice={data.member_price}
        memberChildPrice={data.member_child}
        guestPrice={data.guest_price}
        guestChildPrice={data.guest_child}
        name={name}
        phone={phone}
        setName={setName}
        setPhone={setPhone}
        onSubmit={submit}
        onClear={() => {
          setSelected({});
          setPeople({});
        }}
        loading={loading}
      />
      <div style={{ height: 340 }} />
      {showPass && (
        <div className="sp-back" onClick={() => !loading && setShowPass(false)}>
          <div className="sp-box" onClick={(e) => e.stopPropagation()}>
            <h3>🔒 Enter password</h3>
            <p className="pop-msg">Enter the print password to confirm this booking and print the bill.</p>
            <input
              type="password"
              autoFocus
              value={printPass}
              onChange={(e) => setPrintPass(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !loading && confirmBooking()}
              placeholder="Password"
              style={{ width: "100%", padding: 10, margin: "8px 0", boxSizing: "border-box" }}
            />
            {passErr && <p className="err">{passErr}</p>}
            <div className="sp-actions">
              <button className="sp-btn" onClick={() => setShowPass(false)} disabled={loading}>Cancel</button>
              <button className="sp-btn" onClick={confirmBooking} disabled={loading}>
                {loading ? "Checking...." : "Confirm & Print"}
              </button>
            </div>
          </div>
        </div>
      )}
      {popup && (
        <div className="sp-back" onClick={() => setPopup("")}>
          <div className="sp-box" onClick={(e) => e.stopPropagation()}>
            <h3>⚠ Please check</h3>
            <p className="pop-msg">{popup}</p>
            <div className="sp-actions">
              <button className="sp-btn" onClick={() => setPopup("")}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}