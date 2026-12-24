import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { API_BASE } from "../config.js";

const BASE_ENCLOSURES = ["A", "B", "C", "D", "E", "F"];
const encOf = (seat) => String(seat || "").split("-")[0];

export default function AdminReports() {
  const nav = useNavigate();
  const token = localStorage.getItem("admin_token");
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");      // all / paid / pending
  const [enc, setEnc] = useState("all");            // all / A / B / ... / F
  const [from, setFrom] = useState("");             // yyyy-mm-dd
  const [to, setTo] = useState("");                 // yyyy-mm-dd
  const [confirmB, setConfirmB] = useState(null);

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

  const cancel = (b) => setConfirmB(b);
  const doCancel = async () => {
    const b = confirmB;
    setConfirmB(null);
    await call("cancel_booking", { id: b.id });
    load();
  };
  const logout = () => { localStorage.removeItem("admin_token"); nav("/admin"); };

  // ---- build filtered view: list of { b: booking, items: [seat rows] } ----
  const view = useMemo(() => {
    if (!data) return [];
    const s = q.toLowerCase();
    return data.bookings
      .map((b) => {
        const gs = b.guests || [];
        const seats = b.seats || [];
        let items = gs.length
          ? gs.map((g) => ({
              seat: g.seat, name: g.name || "", phone: g.phone || "",
              type: g.type, code: g.member_code || "", price: Number(g.price) || 0,
            }))
          : seats.map((seat) => ({
              seat, name: b.customer_name, phone: b.phone, type: "", code: "",
              price: (Number(b.total_amount) || 0) / (seats.length || 1),
            }));
        if (enc !== "all") items = items.filter((i) => encOf(i.seat) === enc);
        return { b, items };
      })
      .filter(({ b, items }) => {
        if (items.length === 0) return false;
        if (filter !== "all" && b.payment_status !== filter) return false;
        const d = (b.created_at || "").slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        if (!s) return true;
        return (
          b.invoice_no.toLowerCase().includes(s) ||
          b.customer_name.toLowerCase().includes(s) ||
          b.phone.includes(s) ||
          items.some((i) => i.name.toLowerCase().includes(s) || i.phone.includes(s))
        );
      });
  }, [data, q, filter, enc, from, to]);

  // enclosure tabs (A to F always shown, plus anything else found in data)
  const enclosures = useMemo(() => {
    const set = new Set(BASE_ENCLOSURES);
    (data?.bookings || []).forEach((b) => (b.seats || []).forEach((s) => set.add(encOf(s))));
    return [...set].sort();
  }, [data]);

  if (!data) return <div className="center-msg">Loading...</div>;

  const t = data.totals;

  // stats for the current filter
  let seatCount = 0, paidAmt = 0, pendAmt = 0;
  view.forEach(({ b, items }) => {
    const sum = items.reduce((a, i) => a + i.price, 0);
    seatCount += items.length;
    if (b.payment_status === "paid") paidAmt += sum; else pendAmt += sum;
  });

  // ---- Excel download (respects all current filters) ----
  const downloadExcel = () => {
    const rows = [];
    view.forEach(({ b, items }) => {
      items.forEach((i) => {
        rows.push({
          Invoice: b.invoice_no,
          Date: b.created_at,
          Enclosure: encOf(i.seat),
          Seat: i.seat,
          Name: i.name,
          Phone: i.phone,
          Type: i.type === "member" ? "Member" : i.type === "guest" ? "Guest" : "",
          "Member Code": i.code,
          Amount: i.price,
          Status: b.payment_status,
          "Payment Ref": b.payment_ref || "",
          "Booked By": b.customer_name,
          "Booking Phone": b.phone,
        });
      });
    });

    // summary sheet: enclosure wise
    const sum = {};
    rows.forEach((r) => {
      const e = r.Enclosure;
      sum[e] = sum[e] || { Enclosure: e, Seats: 0, Members: 0, Guests: 0, "Paid Amount": 0, "Pending Amount": 0 };
      sum[e].Seats += 1;
      if (r.Type === "Member") sum[e].Members += 1;
      if (r.Type === "Guest") sum[e].Guests += 1;
      if (r.Status === "paid") sum[e]["Paid Amount"] += r.Amount;
      else sum[e]["Pending Amount"] += r.Amount;
    });
    const summary = Object.values(sum).sort((a, b) => a.Enclosure.localeCompare(b.Enclosure));
    if (summary.length) {
      summary.push({
        Enclosure: "TOTAL",
        Seats: summary.reduce((a, r) => a + r.Seats, 0),
        Members: summary.reduce((a, r) => a + r.Members, 0),
        Guests: summary.reduce((a, r) => a + r.Guests, 0),
        "Paid Amount": summary.reduce((a, r) => a + r["Paid Amount"], 0),
        "Pending Amount": summary.reduce((a, r) => a + r["Pending Amount"], 0),
      });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [10, 20, 10, 10, 22, 14, 9, 12, 10, 9, 18, 22, 14].map((w) => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, "Bookings");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Summary");

    const name =
      `report_${enc === "all" ? "all-enclosures" : "enclosure-" + enc}` +
      `_${filter}` +
      `${from ? "_from-" + from : ""}${to ? "_to-" + to : ""}.xlsx`;
    XLSX.writeFile(wb, name);
  };

  const clearFilters = () => { setQ(""); setFilter("all"); setEnc("all"); setFrom(""); setTo(""); };

  return (
    <div className="admin-page wide">
      <div className="admin-nav">
        <Link to="/admin/reports" className="on">Reports</Link>
        <Link to="/admin/settings">Settings</Link>
        <Link to="/" state={{ fromAdmin: true }}>Customer page</Link>
        <button className="link-btn" onClick={logout}>Logout</button>
      </div>

      <div className="stats">
        <div><b>{seatCount}</b><span>Seats booked{enc !== "all" ? ` (Encl. ${enc})` : ""}</span></div>
        <div><b>{t.seats_left}</b><span>Seats left (overall)</span></div>
        <div><b>₹{paidAmt}</b><span>Paid</span></div>
        <div><b>₹{pendAmt}</b><span>Pending</span></div>
      </div>

      {/* Filters */}
      <div
        className="filters"
        style={{ display: "flex", flexWrap: "nowrap", gap: 8, alignItems: "center", overflowX: "auto", margin: "12px 0" }}
      >
        <input
          type="date" title="From date" value={from} onChange={(e) => setFrom(e.target.value)}
          style={{ width: 118, flexShrink: 0, fontSize: 13, padding: "6px 4px" }}
        />
        <span style={{ flexShrink: 0, fontSize: 13 }}>to</span>
        <input
          type="date" title="To date" value={to} onChange={(e) => setTo(e.target.value)}
          style={{ width: 118, flexShrink: 0, fontSize: 13, padding: "6px 4px" }}
        />
        <select value={enc} onChange={(e) => setEnc(e.target.value)}>
          <option value="all">All Enclosures</option>
          {enclosures.map((e) => (
            <option key={e} value={e}>Enclosure {e}</option>
          ))}
        </select>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
        <input
          style={{ flex: 3, minWidth: 280, fontSize: 14, padding: "8px 10px" }}
          placeholder="🔍 Search invoice / name / phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          onClick={clearFilters}
          title="Reset all filters"
          style={{
            flexShrink: 0, background: "#fff", color: "#444", border: "1px solid #d0d5dd",
            borderRadius: 8, padding: "7px 12px", fontSize: 13, cursor: "pointer",
          }}
        >
          ↺ Clear
        </button>
        <button
          onClick={downloadExcel}
          disabled={view.length === 0}
          title="Download Excel file"
          style={{
            flexShrink: 0, display: "flex", alignItems: "center", gap: 6,
            background: "#1D6F42", color: "#fff", border: "none", borderRadius: 8,
            padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer",
            opacity: view.length === 0 ? 0.4 : 1,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4" />
            <path d="M4 18v2h16v-2" />
          </svg>
          Excel
        </button>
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
            {view.map(({ b, items }) => {
              const total = items.reduce((a, i) => a + i.price, 0);
              const m = items.filter((i) => i.type === "member");
              const o = items.filter((i) => i.type !== "member");
              const hasTypes = items.some((i) => i.type);
              return (
                <tr key={b.id}>
                  <td>{b.invoice_no}</td>
                  <td>{items.map((i, k) => <div key={k} className="person-line"><b>{i.name}</b></div>)}</td>
                  <td>{items.map((i, k) => <div key={k} className="person-line">{i.phone || "-"}</div>)}</td>
                  <td>
                    {items.map((i, k) => (
                      <div key={k} className="person-line">
                        {i.seat}
                        {i.type ? ` - ${i.type === "member" ? `Member${i.code ? ` (${i.code})` : ""}` : "Guest"}` : ""}
                      </div>
                    ))}
                  </td>
                  <td>
                    <b>₹{total.toFixed(2)}</b>
                    {hasTypes && m.length > 0 && <div className="amt-line">{m.length} Member × ₹{m[0].price}</div>}
                    {hasTypes && o.length > 0 && <div className="amt-line">{o.length} Guest × ₹{o[0].price}</div>}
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
            {view.length === 0 && <tr><td colSpan="8" style={{ textAlign: "center" }}>No bookings</td></tr>}
          </tbody>
        </table>
      </div>

      {confirmB && (
        <div className="sp-back" onClick={() => setConfirmB(null)}>
          <div className="sp-box" onClick={(e) => e.stopPropagation()}>
            <h3>Cancel booking?</h3>
            <p className="pop-msg">
              Cancel <b>{confirmB.invoice_no}</b> ({confirmB.customer_name})?
              All seats in this booking will become available again.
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