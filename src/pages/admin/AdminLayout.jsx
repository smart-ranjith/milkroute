import { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { auth } from "../../firebase/config";
import { onAuthStateChanged, signOut } from "firebase/auth";
import AdminDashboard from "./AdminDashboard";
import AdminApartments from "./AdminApartments";
import AdminProducts from "./AdminProducts";
import AdminCustomers from "./AdminCustomers";
import AdminOrders from "./AdminOrders";
import AdminWallets from "./AdminWallets";
import AdminChats from "./AdminChats";
import AdminHolidays from "./AdminHolidays";
import AdminBroadcast from "./AdminBroadcast";
import AdminReports from "./AdminReports";
import AdminAnalytics from "./AdminAnalytics";
import AdminHelpers from "./AdminHelpers";
import AdminTemplates from "./AdminTemplates";

const TABS = [
  { id: "dashboard", icon: "📊", label: "Dashboard", path: "/admin/dashboard" },
  { id: "orders", icon: "📦", label: "Orders", path: "/admin/orders" },
  { id: "customers", icon: "👥", label: "Customers", path: "/admin/customers" },
  { id: "wallets", icon: "💰", label: "Wallets", path: "/admin/wallets" },
  { id: "chats", icon: "💬", label: "Chats", path: "/admin/chats" },
  {
    id: "apartments",
    icon: "🏢",
    label: "Apartments",
    path: "/admin/apartments",
  },
  { id: "products", icon: "🥛", label: "Products", path: "/admin/products" },
  { id: "templates", icon: "📋", label: "Templates", path: "/admin/templates" },
  { id: "holidays", icon: "📅", label: "Holidays", path: "/admin/holidays" },
  { id: "broadcast", icon: "📢", label: "Broadcast", path: "/admin/broadcast" },
  { id: "reports", icon: "📈", label: "Reports", path: "/admin/reports" },
  { id: "analytics", icon: "📉", label: "Analytics", path: "/admin/analytics" },
  { id: "helpers", icon: "🚴", label: "Helpers", path: "/admin/helpers" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) navigate("/admin/login");
      else setAdminEmail(user.email);
    });
    return unsub;
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const currentTab = TABS.find((t) => location.pathname.startsWith(t.path));

  return (
    <div className="flex flex-col h-screen bg-stone-50">
      {/* Top bar */}
      <div className="bg-white border-b border-stone-100 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setMenuOpen((p) => !p)}
          className="flex items-center gap-2 font-black text-lg text-stone-800"
        >
          <span>🥛</span>
          <span>MilkRoute</span>
          <span className="text-stone-300 text-sm">Admin</span>
        </button>
        <button
          onClick={handleLogout}
          className="text-sm text-stone-400 hover:text-red-500 transition-colors"
        >
          Logout
        </button>
      </div>

      {/* Horizontal tab scroll */}
      <div className="bg-white border-b border-stone-100 px-4 py-2 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => navigate(t.path)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
              location.pathname.startsWith(t.path)
                ? "bg-amber-100 text-amber-700"
                : "text-stone-500 hover:bg-stone-100"
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Page content */}
      <div className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="apartments" element={<AdminApartments />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="templates" element={<AdminTemplates />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="wallets" element={<AdminWallets />} />
          <Route path="chats" element={<AdminChats />} />
          <Route path="holidays" element={<AdminHolidays />} />
          <Route path="broadcast" element={<AdminBroadcast />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="helpers" element={<AdminHelpers />} />
          <Route path="*" element={<AdminDashboard />} />
        </Routes>
      </div>
    </div>
  );
}
