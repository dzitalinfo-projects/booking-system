import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config.js";

export default function AdminLogin() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setErr("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api.php?action=login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const j = await res.json();
      if (j.success) {
        localStorage.setItem("admin_token", j.token);
        nav("/admin/reports");
      } else setErr(j.error || "Login failed");
    } catch {
      setErr("Cannot connect to server");
    }
    setLoading(false);
  };

  return (
    <div className="login-box">
      <h2>Admin Login</h2>
      <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
      <input
        type="password" placeholder="Password" value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && login()}
      />
      {err && <p className="err">{err}</p>}
      <button className="submit-btn" disabled={loading} onClick={login}>
        {loading ? "Please wait..." : "Login"}
      </button>
    </div>
  );
}