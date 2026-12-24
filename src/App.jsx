import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Invoice from "./pages/Invoice.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminReports from "./pages/AdminReports.jsx";
import AdminSettings from "./pages/AdminSettings.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/invoice/:id" element={<Invoice />} />
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/reports" element={<AdminReports />} />
      <Route path="/admin/settings" element={<AdminSettings />} />
    </Routes>
  );
}