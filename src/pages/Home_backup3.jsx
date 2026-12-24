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
    const [people, setPeople] = useState({});   // seatId -> { name, phone, type }
const setPerson = (id, field, value) =>
  setPeople((p) => ({ ...p, [id]: { name: "", phone: "", type: "", member_code: "", ...(p[id] || {}), [field]: value } }));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
        if (Object.keys(copy).length >= 30) { alert("Maximum 30 seats per booking"); return prev; }
        copy[seat.id] = { id: seat.id, label: `${enc}-${table.is_vip ? "V" : ""}${table.table_no}${seat.letter}`, price: 0 };
      }
      return copy;
    });
  };

  const submit = async () => {
    if (!name.trim()) return alert("Please enter your name");
    if (phone.length !== 10) return alert("Enter 10 digit phone number");
    const ids = Object.keys(selected).map(Number);
    for (const id of ids) {
      const p = people[id] || {};
      if (!(p.name || "").trim()) return alert(`Enter name for seat ${selected[id].label}`);
      if (!p.type) return alert(`Select Member or Guest for seat ${selected[id].label}`);
      if (p.type === "member" && !(p.member_code || "").trim()) return alert(`Enter member code for seat ${selected[id].label}`);
      if (p.phone && p.phone.length !== 10) return alert(`Enter 10 digit mobile for seat ${selected[id].label}`);
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api.php?action=book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, phone, seat_ids: ids,
          guests: ids.map((id) => ({
            seat_id: id,
            name: people[id].name.trim(),
            phone: people[id].phone || "",
            type: people[id].type,
            member_code: people[id].type === "member" ? (people[id].member_code || "").trim() : "",
          })),
        }), 
      });
      const j = await res.json();
      if (j.success) nav(`/invoice/${j.booking_id}${fromAdmin ? "?admin=1" : ""}`);
      else { alert(j.error || "Booking failed"); setSelected({}); load(); }
    } catch {
      alert("Server error. Try again.");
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
        <span><i className="dot selected" /> Selected</span>
        <span><i className="dot booked" /> Booked</span>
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
        items={items} people={people} setPerson={setPerson}
        memberPrice={data.member_price} guestPrice={data.guest_price}
        name={name} phone={phone}
        setName={setName} setPhone={setPhone}
        onSubmit={submit} onClear={() => { setSelected({}); setPeople({}); }} loading={loading}
      />
    <div style={{ height: 340 }} />
    </div>
  );
}