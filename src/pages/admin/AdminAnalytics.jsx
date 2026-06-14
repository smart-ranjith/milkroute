import { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminAnalytics() {
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const [custSnap, txnSnap, prodSnap] = await Promise.all([
        getDocs(collection(db, "customers")),
        getDocs(collection(db, "transactions")),
        getDocs(collection(db, "products")),
      ]);
      setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setTransactions(txnSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    };
    fetchAll();
  }, []);

  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-IN", { month: "short" }),
    });
  }

  const revenueData = months.map((m) => ({
    ...m,
    rev: transactions
      .filter((t) => t.date?.startsWith(m.key) && t.type === "debit")
      .reduce((s, t) => s + t.amount, 0),
  }));

  const maxRev = Math.max(...revenueData.map((d) => d.rev), 1);

  const prodCount = {};
  customers.forEach((c) =>
    (c.sub || []).forEach((s) => {
      prodCount[s.productId] = (prodCount[s.productId] || 0) + s.qty;
    }),
  );
  const topProds = Object.entries(prodCount)
    .map(([pid, cnt]) => ({
      name: products.find((p) => p.id === pid)?.name || "Unknown",
      unit: products.find((p) => p.id === pid)?.unit || "",
      cnt,
    }))
    .sort((a, b) => b.cnt - a.cnt)
    .slice(0, 5);

  const activeC = customers.filter((c) => c.active);
  const avgWallet =
    activeC.length > 0
      ? Math.round(activeC.reduce((s, c) => s + c.wallet, 0) / activeC.length)
      : 0;

  const totalRevenue = transactions
    .filter((t) => t.type === "debit")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">Analytics 📈</h2>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                icon: "👥",
                label: "Active Customers",
                value: activeC.length,
                bg: "bg-amber-50",
                text: "text-amber-700",
              },
              {
                icon: "💰",
                label: "Avg. Wallet",
                value: `₹${avgWallet}`,
                bg: "bg-teal-50",
                text: "text-teal-700",
              },
              {
                icon: "📦",
                label: "Total Deliveries",
                value: transactions.filter((t) => t.type === "debit").length,
                bg: "bg-purple-50",
                text: "text-purple-700",
              },
              {
                icon: "💵",
                label: "Total Revenue",
                value: `₹${totalRevenue}`,
                bg: "bg-green-50",
                text: "text-green-700",
              },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-2xl p-4`}>
                <p className="text-2xl mb-1">{s.icon}</p>
                <p className={`text-2xl font-black ${s.text}`}>{s.value}</p>
                <p className="text-xs text-stone-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Revenue chart */}
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
            <p className="font-black text-sm text-stone-800 mb-4">
              Revenue — Last 6 Months
            </p>
            <div className="flex items-end gap-2 h-32">
              {revenueData.map((d, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <p className="text-xs font-bold text-amber-600">
                    {d.rev > 0 ? `₹${d.rev}` : ""}
                  </p>
                  <div
                    className="w-full rounded-t-lg transition-all"
                    style={{
                      height: `${Math.max(4, (d.rev / maxRev) * 80)}px`,
                      background:
                        i === revenueData.length - 1 ? "#D97706" : "#FDE68A",
                    }}
                  />
                  <p className="text-xs text-stone-400">{d.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Top products */}
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
            <p className="font-black text-sm text-stone-800 mb-3">
              Top Products by Subscription
            </p>
            {topProds.length === 0 ? (
              <p className="text-stone-400 text-sm text-center py-4">
                No subscriptions yet
              </p>
            ) : (
              topProds.map((p, i) => (
                <div key={i} className="flex items-center gap-3 mb-3 last:mb-0">
                  <span className="text-xs font-bold text-stone-400 w-4">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-stone-700">
                      {p.name} {p.unit}
                    </p>
                    <div className="h-1.5 rounded-full bg-stone-100 mt-1">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{
                          width: `${(p.cnt / topProds[0].cnt) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-bold text-stone-500">
                    ×{p.cnt}
                  </span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
