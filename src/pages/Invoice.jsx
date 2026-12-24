import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { API_BASE } from "../config.js";

export default function Invoice() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const isAdmin = sp.get("admin") === "1" && !!localStorage.getItem("admin_token");
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api.php?action=booking&id=${id}`)
      .then((r) => r.json())
      .then((j) => (j.error ? setErr(j.error) : setD(j)))
      .catch(() => setErr("Cannot connect to server"));
  }, [id]);

  if (err) return <div className="center-msg">{err}</div>;
  if (!d) return <div className="center-msg">Loading...</div>;

  const b = d.booking;
  let guests = [];
  try { guests = JSON.parse(b.guests_json || "[]"); } catch { guests = []; }

  const typeLabel = (type) => {
    if (type === "member") return "Member";
    if (type === "member_child") return "Member Child";
    if (type === "guest_child") return "Guest Child";
    return "Guest";
  };

  const members = guests.filter((g) => g.type === "member");
  const memberChildren = guests.filter((g) => g.type === "member_child");
  const guestsOnly = guests.filter((g) => g.type === "guest");
  const guestChildren = guests.filter((g) => g.type === "guest_child");

  const sum = (arr) => arr.reduce((n, g) => n + Number(g.price || 0), 0);
  const memberTotal = sum(members);
  const memberChildTotal = sum(memberChildren);
  const guestTotal = sum(guestsOnly);
  const guestChildTotal = sum(guestChildren);

  return (
    <div className="invoice-page">
      {isAdmin && (
        <div className="admin-back no-print">
          <Link to="/admin/reports">← Reports</Link>
          <Link to="/admin/settings">Settings</Link>
        </div>
      )}

      <div className="invoice" id="invoice">
        <h2>{d.event_name}</h2>
        <p className="center">5 December 2026</p>
        <hr />
        <div className="row"><span>Invoice No</span><b>{b.invoice_no}</b></div>
        <div className="row"><span>Booked on</span><b>{b.created_at}</b></div>
        <div className="row"><span>Name</span><b>{b.customer_name}</b></div>
        <div className="row"><span>Phone</span><b>{b.phone}</b></div>
        <hr />

        <table className="inv-table">
          <thead>
            <tr><th>Seat</th><th>Name</th><th>Type</th><th style={{ textAlign: "right" }}>₹</th></tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g.seat}>
                <td>{g.seat}</td>
                <td>{g.name}</td>
                <td>
                  {typeLabel(g.type)}
                  {(g.type === "member" || g.type === "member_child") && g.member_code ? (
                    <small> ({g.member_code})</small>
                  ) : null}
                </td>
                <td style={{ textAlign: "right" }}>{Number(g.price).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr />

        {members.length > 0 && (
          <div className="row">
            <span>Members: {members.length} × ₹{Number(members[0].price)}</span>
            <b>₹{memberTotal.toFixed(2)}</b>
          </div>
        )}
        {memberChildren.length > 0 && (
          <div className="row">
            <span>Member Children: {memberChildren.length} × ₹{Number(memberChildren[0].price)}</span>
            <b>₹{memberChildTotal.toFixed(2)}</b>
          </div>
        )}
        {guestsOnly.length > 0 && (
          <div className="row">
            <span>Guests: {guestsOnly.length} × ₹{Number(guestsOnly[0].price)}</span>
            <b>₹{guestTotal.toFixed(2)}</b>
          </div>
        )}
        {guestChildren.length > 0 && (
          <div className="row">
            <span>Guest Children: {guestChildren.length} × ₹{Number(guestChildren[0].price)}</span>
            <b>₹{guestChildTotal.toFixed(2)}</b>
          </div>
        )}
        <div className="row"><span>Total seats</span><b>{b.seat_count}</b></div>
        <div className="row big"><span>Total Amount</span><b>₹{Number(b.total_amount).toFixed(2)}</b></div>
        <div className="row">
          <span>Payment</span>
          <b className={b.payment_status === "paid" ? "paid" : "pending"}>
            {b.payment_status.toUpperCase()}
          </b>
        </div>
        {b.payment_status !== "paid" && (
          <div className="qr-box">
            {d.qr_data || d.qr_url ? (
              <>
                <p>Scan to pay ₹{Number(b.total_amount).toFixed(2)}</p>
                <img src={d.qr_data || d.qr_url} alt="Payment QR" />
              </>
            ) : (
              <p>Payment QR not set. Please contact the organiser.</p>
            )}
          </div>
        )}
        <p className="center small">Thank you! Show this invoice at the entry.</p>
      </div>

      <div className="inv-actions no-print">
        <button className="submit-btn" onClick={() => window.print()}>🖨 Print</button>
        <Link to="/" state={isAdmin ? { fromAdmin: true } : undefined} className="back-link">Book more seats</Link>
      </div>
    </div>
  );
}