import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config.js";

export default function AdminSettings() {
  const nav = useNavigate();
  const token = localStorage.getItem("admin_token");
  const [memberPrice, setMemberPrice] = useState("");
  const [memberChildPrice, setMemberChildPrice] = useState("");
  const [guestPrice, setGuestPrice] = useState("");
  const [guestChildPrice, setGuestChildPrice] = useState("");
  const [printPass, setPrintPass] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState("");

  // password
  const [username, setUsername] = useState("admin");
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [pMsg, setPMsg] = useState("");
  const [pOk, setPOk] = useState(false);
  const logout = () => { localStorage.removeItem("admin_token"); nav("/admin"); };

  const load = () => {
    fetch(`${API_BASE}/api.php?action=get_settings`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => {
        if (j.error) { localStorage.removeItem("admin_token"); return nav("/admin"); }
        setMemberPrice(j.member_price);
        setMemberChildPrice(j.member_child ?? "");
        setGuestPrice(j.guest_price);
        setGuestChildPrice(j.guest_child ?? "");
        setPrintPass(j.print_password || "");
        setQrUrl(j.qr_url);
      });
  };
  useEffect(() => {
    if (!token) return nav("/admin");
    load();
  }, []);

  const save = async () => {
    const fd = new FormData();
    fd.append("member_price", memberPrice);
    fd.append("member_child", memberChildPrice);
    fd.append("guest_price", guestPrice);
    fd.append("guest_child", guestChildPrice);
    fd.append("print_password", printPass);
    if (file) fd.append("qr", file);
    const res = await fetch(`${API_BASE}/api.php?action=save_settings`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const j = await res.json();
    if (j.success) { setMsg("Saved ✔"); setFile(null); load(); }
    else setMsg(j.error || "Failed");
  };

  const changePassword = async () => {
    setPMsg("");
    const res = await fetch(`${API_BASE}/api.php?action=change_password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username, old_password: oldPass, new_password: newPass }),
    });
    const j = await res.json();
    if (j.success) { setPOk(true); setPMsg("Password changed ✔"); setOldPass(""); setNewPass(""); }
    else { setPOk(false); setPMsg(j.error || "Failed"); }
  };

  return (
    <div className="admin-page">
      <div className="admin-nav">
        <Link to="/admin/reports">Reports</Link>
        <Link to="/admin/settings" className="on">Settings</Link>
        <Link to="/" state={{ fromAdmin: true }}>Customer page</Link>
        <button className="link-btn" onClick={logout}>Logout</button>
      </div>
      <div className="card">
        <h3>Seat prices (₹)</h3>
        <label>Member price (per person)</label>
        <input type="number" value={memberPrice} onChange={(e) => setMemberPrice(e.target.value)} />
        <label>Member child price (per child)</label>
        <input type="number" value={memberChildPrice} onChange={(e) => setMemberChildPrice(e.target.value)} />
        <label>Guest price (per person)</label>
        <input type="number" value={guestPrice} onChange={(e) => setGuestPrice(e.target.value)} />
        <label>Guest child price (per child)</label>
        <input type="number" value={guestChildPrice} onChange={(e) => setGuestChildPrice(e.target.value)} />
        <small>New bookings use these prices. Old bookings keep their amount.</small>
      </div>

      <div className="card">
        <h3>Print password</h3>
        <label>Password captains must enter to confirm &amp; print a booking</label>
        <input type="text" value={printPass} onChange={(e) => setPrintPass(e.target.value)} />
        <small>Leave empty to turn off the password. Click "Save settings" after changing.</small>
      </div>

      <div className="card">
        <h3>Payment QR</h3>
        {qrUrl ? <img className="qr-preview" src={qrUrl} alt="QR" /> : <p>No QR uploaded yet</p>}
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
      </div>

      <button className="submit-btn" onClick={save}>Save settings</button>
      {msg && <p className="ok">{msg}</p>}

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Change admin password</h3>
        <label>Username</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} />
        <label>Old password</label>
        <input type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)} />
        <label>New password</label>
        <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
        <button className="submit-btn" onClick={changePassword}>Change password</button>
        {pMsg && <p className={pOk ? "ok" : "err"}>{pMsg}</p>}
      </div>
    </div> 
  );
}