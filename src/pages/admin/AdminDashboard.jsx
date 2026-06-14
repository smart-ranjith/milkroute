import { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase/config";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    lowBalance: 0,
    todayRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const custSnap = await getDocs(collection(db, "customers"));
        const customers = custSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const active = customers.filter((c) => c.active);

        const prodSnap = await getDocs(collection(db, "products"));
        const products = prodSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        const lowBal = active.filter((c) => {
          const daily = (c.sub || []).reduce((s, i) => {
            const p = products.find((x) => x.id === i.productId);
            return s + (p ? p.price * i.qty : 0);
          }, 0);
          return daily > 0 && c.wallet / daily < 3;
        });

        const today = new Date().toISOString().split("T")[0];
        const txnSnap = await getDocs(
          query(
            collection(db, "transactions"),
            where("type", "==", "debit"),
            where("date", "==", today),
          ),
        );
        const todayRev = txnSnap.docs.reduce((s, d) => s + d.data().amount, 0);

        setStats({
          totalCustomers: customers.length,
          activeCustomers: active.length,
          lowBalance: lowBal.length,
          todayRevenue: todayRev,
        });
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Dashboard</h2>
        <p className="text-xs text-stone-400">
          {new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50 rounded-2xl p-4">
              <p className="text-2xl mb-1">👥</p>
              <p className="text-2xl font-black text-amber-700">
                {stats.totalCustomers}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">Total Customers</p>
            </div>
            <div className="bg-teal-50 rounded-2xl p-4">
              <p className="text-2xl mb-1">✅</p>
              <p className="text-2xl font-black text-teal-700">
                {stats.activeCustomers}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">Active Customers</p>
            </div>
            <div className="bg-red-50 rounded-2xl p-4">
              <p className="text-2xl mb-1">⚠️</p>
              <p className="text-2xl font-black text-red-600">
                {stats.lowBalance}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">Low Balance</p>
            </div>
            <div className="bg-green-50 rounded-2xl p-4">
              <p className="text-2xl mb-1">💰</p>
              <p className="text-2xl font-black text-green-700">
                ₹{stats.todayRevenue}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">Today Revenue</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-100 p-4">
            <p className="font-black text-sm text-stone-800 mb-3">
              🚀 Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => navigate("/admin/orders")}
                className="flex items-center gap-2 bg-stone-50 hover:bg-amber-50 rounded-xl p-3 transition-colors"
              >
                <span>📦</span>
                <span className="text-xs font-semibold text-stone-600">
                  Today's Orders
                </span>
              </button>
              <button
                onClick={() => navigate("/admin/customers")}
                className="flex items-center gap-2 bg-stone-50 hover:bg-amber-50 rounded-xl p-3 transition-colors"
              >
                <span>👤</span>
                <span className="text-xs font-semibold text-stone-600">
                  Customers
                </span>
              </button>
              <button
                onClick={() => navigate("/admin/wallets")}
                className="flex items-center gap-2 bg-stone-50 hover:bg-amber-50 rounded-xl p-3 transition-colors"
              >
                <span>💰</span>
                <span className="text-xs font-semibold text-stone-600">
                  Top-up Wallet
                </span>
              </button>
              <button
                onClick={() => navigate("/admin/broadcast")}
                className="flex items-center gap-2 bg-stone-50 hover:bg-amber-50 rounded-xl p-3 transition-colors"
              >
                <span>📢</span>
                <span className="text-xs font-semibold text-stone-600">
                  Broadcast
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
