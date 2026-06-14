import { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import CustHome from "./CustHome";
import CustSubscription from "./CustSubscription";
import CustWallet from "./CustWallet";
import CustChat from "./CustChat";
import CustVacation from "./CustVacation";
import CustHistory from "./CustHistory";

const TABS = [
  { id: "home", icon: "🏠", label: "Home", path: "/customer/home" },
  { id: "orders", icon: "🥛", label: "Orders", path: "/customer/orders" },
  { id: "wallet", icon: "💰", label: "Wallet", path: "/customer/wallet" },
  { id: "chat", icon: "💬", label: "Chat", path: "/customer/chat" },
  { id: "vacation", icon: "🏖️", label: "Vacation", path: "/customer/vacation" },
  { id: "history", icon: "📋", label: "History", path: "/customer/history" },
];

export default function CustomerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
    const checkReminder = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      if ((h === 4 && m === 0) || (h === 16 && m === 0)) {
        if (Notification.permission === "granted") {
          new Notification("🥛 MilkRoute Reminder", {
            body:
              h === 4
                ? "Last chance to edit your morning order! Cutoff at 4:30 AM"
                : "Last chance to edit your evening order! Cutoff at 4:30 PM",
            icon: "/icons/icon-192.png",
          });
        }
      }
    };
    const interval = setInterval(checkReminder, 60000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    const stored = localStorage.getItem("customer");
    const loginTime = localStorage.getItem("customerLoginTime");
    if (!stored || !loginTime) {
      navigate("/customer/login");
      return;
    }
    const daysDiff = (Date.now() - Number(loginTime)) / (1000 * 60 * 60 * 24);
    if (daysDiff > 30) {
      localStorage.removeItem("customer");
      localStorage.removeItem("customerLoginTime");
      navigate("/customer/login");
      return;
    }
    setCustomer(JSON.parse(stored));
  }, []);

  const logout = () => {
    localStorage.removeItem("customer");
    navigate("/");
  };

  if (!customer)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );

  return (
    <div className="flex flex-col h-screen bg-stone-50">
      <div className="flex-1 overflow-y-auto pb-20">
        <Routes>
          <Route
            path="home"
            element={<CustHome customer={customer} setCustomer={setCustomer} />}
          />
          <Route
            path="orders"
            element={
              <CustSubscription customer={customer} setCustomer={setCustomer} />
            }
          />
          <Route
            path="wallet"
            element={
              <CustWallet customer={customer} setCustomer={setCustomer} />
            }
          />
          <Route path="chat" element={<CustChat customer={customer} />} />
          <Route
            path="vacation"
            element={
              <CustVacation customer={customer} setCustomer={setCustomer} />
            }
          />
          <Route path="history" element={<CustHistory customer={customer} />} />
          <Route
            path="*"
            element={<CustHome customer={customer} setCustomer={setCustomer} />}
          />
        </Routes>
      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-100 flex shadow-lg z-20">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => navigate(t.path)}
            className={`flex-1 flex flex-col items-center py-2.5 text-xs font-semibold transition-colors relative ${
              location.pathname === t.path
                ? "text-amber-600"
                : "text-stone-400 hover:text-stone-600"
            }`}
          >
            <span className="text-xl leading-none mb-0.5">{t.icon}</span>
            <span>{t.label}</span>
            {location.pathname === t.path && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-amber-500 rounded-full" />
            )}
          </button>
        ))}
        <button
          onClick={logout}
          className="flex-1 flex flex-col items-center py-2.5 text-xs font-semibold text-stone-400 hover:text-red-500"
        >
          <span className="text-xl leading-none mb-0.5">🚪</span>
          <span>Exit</span>
        </button>
      </div>
    </div>
  );
}
