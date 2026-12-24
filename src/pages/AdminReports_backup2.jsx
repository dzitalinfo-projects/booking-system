import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config.js";

export default function AdminReports() {
  const nav = useNavigate();
  const token = localStorage.getItem("admin_token");
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmB, setConfirmB] = useState(null);   // booking waiting for cancel confirmation

  const call = async (action, body) => {
    const res = await fetch(`${API_BASE}/api.php?action=${action}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json();
    if (j.error === "Unauthorized" || j.error === "Session expired") {
      localStorage.removeItem("admin_token");
      nav("/admin");
    }
    return j;
  };

  const load = () => call("reports").then((j) => !j.error && setData(j));
  useEffect(() => {
    if (!token) return nav("/admin");
    load();
  }, []);

  const togglePaid = async (b) => {
    if (b.payment_status === "pending") {
      const ref = prompt("Payment reference / UPI id (optional)") ?? null;
      if (ref === null) return;
      await call("mark_paid", { id: b.id, status: "paid", payment_ref: ref });
    } else {
      await call("mark_paid", { id: b.id, status: "pending" });
    }
    load();
  };

  const cancel = (b) => setConfirmB(b);   // just opens the popup

  const doCancel = async () => {
    const b = confirmB;
    setConfirmB(null);
    await call("cancel_booking", { id: b.id });
    load();
  };

  const logout = () => { localStorage.removeItem("admin_token"); nav("/admin"); };

  if (!data) return <div className="center-msg">Loading...</div>;

  const t = data.totals;
  const list = data.bookings.filter((b) => {
    if (filter !== "all" && b.payment_status !== filter) return false;
    const s = q.toLowerCase();
    return !s || b.invoice_no.toLowerCase().includes(s) || b.customer_name.toLowerCase().includes(s) || b.phone.includes(s);
  });

  return (
    <div className="admin-page wide">
      <div className="admin-nav">
        <Link to="/admin/reports" className="on">Reports</Link>
        <Link to="/admin/settings">Settings</Link>
        <Link to="/" state={{ fromAdmin: true }}>Customer page</Link>
        <button className="link-btn" onClick={logout}>Logout</button>
      </div>

      <div className="stats">
        <div><b>{t.booked_seats}</b><span>Seats booked</span></div>
        <div><b>{t.seats_left}</b><span>Seats left</span></div>
        <div><b>₹{t.paid_amount}</b><span>Paid</span></div>
        <div><b>₹{t.pending_amount}</b><span>Pending</span></div>
      </div>

      <div className="filters">
        <input placeholder="Search invoice / name / phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="rep-table">
          <thead>
            <tr>
              <th>Invoice</th><th>Name</th><th>Phone</th><th>Seats / People</th>
              <th>Amount</th><th>Status</th><th>Time</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
           {list.map((b) => {
            const gs = b.guests || [];
            const has = gs.length > 0;
            return (
              <tr key={b.id}>
                <td>{b.invoice_no}</td>

                <td>
                  {has
                    ? gs.map((g, i) => <div key={i} className="person-line"><b>{g.name}</b></div>)
                    : b.customer_name}
                </td>

                <td>
                  {has
                    ? gs.map((g, i) => <div key={i} className="person-line">{g.phone || "-"}</div>)
                    : b.phone}
                </td>

                <td>
                  {has
                    ? gs.map((g, i) => (
                        <div key={i} className="person-line">
                          {g.seat} - {g.type === "member"
                            ? `Member${g.member_code ? ` (${g.member_code})` : ""}`
                            : "Guest"}
                        </div>
                      ))
                    : b.seats.join(", ")}
                </td>

                <td>
                  <b>₹{Number(b.total_amount).toFixed(2)}</b>
                  {(() => {
                    const m = gs.filter((g) => g.type === "member");
                    const o = gs.filter((g) => g.type !== "member");
                    return (
                      <>
                        {m.length > 0 && <div className="amt-line">{m.length} Member × ₹{Number(m[0].price)}</div>}
                        {o.length > 0 && <div className="amt-line">{o.length} Guest × ₹{Number(o[0].price)}</div>}
                      </>
                    );
                  })()}
                </td>

                <td>
                  <span className={"badge " + b.payment_status}>{b.payment_status}</span>
                  {b.payment_ref ? <small> {b.payment_ref}</small> : null}
                </td>
                <td>{b.created_at}</td>
                <td className="actions">
                  <button onClick={() => togglePaid(b)}>
                    {b.payment_status === "pending" ? "Mark paid" : "Mark pending"}
                  </button>
                  <Link to={`/invoice/${b.id}?admin=1`} target="_blank">Print</Link>
                  <button className="danger" onClick={() => cancel(b)}>Cancel</button>
                </td>
              </tr>
            );
          })}
            {list.length === 0 && <tr><td colSpan="8" style={{ textAlign: "center" }}>No bookings</td></tr>}
          </tbody>
        </table>
      </div>

      {confirmB && (
        <div className="sp-back" onClick={() => setConfirmB(null)}>
          <div className="sp-box" onClick={(e) => e.stopPropagation()}>
            <h3>Cancel booking?</h3>
            <p className="pop-msg">
              Cancel <b>{confirmB.invoice_no}</b> ({confirmB.customer_name})?
              The seats will become available again.
            </p>
            <div className="sp-actions">
              <button className="sp-btn ghost" onClick={() => setConfirmB(null)}>No, keep it</button>
              <button className="sp-btn danger" onClick={doCancel}>Yes, cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}