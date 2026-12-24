import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { API_BASE } from "../config.js";

export default function Invoice() {
  const { id } = useParams();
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

  // group seats by table: "A-12" -> ["C","D"]
  const groups = {};
  d.seats.forEach((s) => {
    const key = `${s.enclosure}|${s.table_no}`;
    if (!groups[key]) groups[key] = { enclosure: s.enclosure, table_no: s.table_no, is_vip: s.is_vip, letters: [] };
    groups[key].letters.push(s.seat_letter);
  });

  return (
    <div className="invoice-page">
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
            <tr><th>Enc</th><th>Table</th><th>Seats</th></tr>
          </thead>
          <tbody>
            {Object.values(groups).map((g) => (
              <tr key={g.enclosure + g.table_no}>
                <td>{g.enclosure}</td>
                <td>{g.table_no}{g.is_vip ? " (VIP)" : ""}</td>
                <td>{g.letters.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr />
        <div className="row"><span>Total seats</span><b>{b.seat_count}</b></div>
        <div className="row big"><span>Amount</span><b>₹{Number(b.total_amount).toFixed(2)}</b></div>
        <div className="row">
          <span>Payment</span>
          <b className={b.payment_status === "paid" ? "paid" : "pending"}>
            {b.payment_status.toUpperCase()}
          </b>
        </div>

        {b.payment_status !== "paid" && (
          <div className="qr-box">
            {d.qr_url ? (
              <>
                <p>Scan to pay ₹{Number(b.total_amount).toFixed(2)}</p>
                <img src={d.qr_url} alt="Payment QR" />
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
        <Link to="/" className="back-link">Book more seats</Link>
      </div>
    </div>
  );
}