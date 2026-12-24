import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config.js";

import BookingBar from "../components/BookingBar.jsx";

import VenueMap from "../components/VenueMap.jsx";

export default function Home() {
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("");   // "" = full map
  const [selected, setSelected] = useState({});   // seatId -> {id,label,price}
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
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
        copy[seat.id] = { id: seat.id, label: `${enc}-${table.table_no}${seat.letter}`, price: seat.price };
      }
      return copy;
    });
  };

  const submit = async () => {
    if (!name.trim()) return alert("Please enter your name");
    if (phone.length !== 10) return alert("Enter 10 digit phone number");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api.php?action=book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, seat_ids: Object.keys(selected).map(Number) }),
      });
      const j = await res.json();
      if (j.success) nav(`/invoice/${j.booking_id}`);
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
        items={items} name={name} phone={phone}
        setName={setName} setPhone={setPhone}
        onSubmit={submit} onClear={() => setSelected({})} loading={loading}
      />
      <div style={{ height: 150 }} />
    </div>
  );
}