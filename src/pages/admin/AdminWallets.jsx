import { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminWallets() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const fetchAll = async () => {
    const [custSnap, prodSnap] = await Promise.all([
      getDocs(collection(db, "customers")),
      getDocs(collection(db, "products")),
    ]);
    setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const dailySpend = (c) =>
    (c.sub || []).reduce((s, i) => {
      const p = products.find((x) => x.id === i.productId);
      return s + (p ? p.price * i.qty : 0);
    }, 0);

  const daysLeft = (c) => {
    const spend = dailySpend(c);
    return spend === 0 ? null : Math.floor(c.wallet / spend);
  };

  const balStatus = (days) => {
    if (days === null) return "none";
    if (days >= 7) return "safe";
    if (days >= 3) return "warn";
    return "crit";
  };

  const statusStyle = {
    safe: { text: "text-green-600", bg: "bg-green-50" },
    warn: { text: "text-amber-600", bg: "bg-amber-50" },
    crit: { text: "text-red-500", bg: "bg-red-50" },
    none: { text: "text-stone-400", bg: "" },
  };

  const sorted = [...customers]
    .filter((c) => c.active)
    .sort((a, b) => {
      const da = daysLeft(a) ?? 999;
      const db2 = daysLeft(b) ?? 999;
      return da - db2;
    });

  const topup = async () => {
    if (!amount || isNaN(amount) || Number(amount) < 1) return;
    setSaving(true);
    const amt = Number(amount);
    await updateDoc(doc(db, "customers", selected.id), {
      wallet: selected.wallet + amt,
    });
    await addDoc(collection(db, "transactions"), {
      customerId: selected.id,
      milkId: selected.milkId,
      type: "credit",
      amount: amt,
      reason: "Admin top-up" + (note ? ": " + note : ""),
      date: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
    });
    setSaving(false);
    setSuccess(true);
    setAmount("");
    setNote("");
    setTimeout(() => {
      setSuccess(false);
      setSelected(null);
      fetchAll();
    }, 1500);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Wallets</h2>
        <span className="text-xs text-stone-400">Sorted by urgency</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">💰</p>
          <p className="font-semibold text-stone-700">No customers yet</p>
        </div>
      ) : (
        sorted.map((c) => {
          const days = daysLeft(c);
          const status = balStatus(days);
          const style = statusStyle[status];
          return (
            <div
              key={c.id}
              onClick={() => setSelected(c)}
              className={`${style.bg} rounded-2xl border border-stone-100 bg-white p-4 flex justify-between items-center cursor-pointer hover:shadow-md transition-shadow`}
            >
              <div>
                <p className="font-bold text-sm text-stone-800">{c.name}</p>
                <p className="text-xs text-stone-400">
                  {c.milkId} · {c.flat}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-black text-lg ${style.text}`}>
                  ₹{c.wallet}
                </p>
                {days !== null && (
                  <p className="text-xs text-stone-400">
                    {days >= 999 ? "No sub" : `${days} days`}
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Topup Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Top-up: {selected.name}</h3>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            {success ? (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
                <p className="text-green-600 font-bold">
                  ✅ Wallet topped up successfully!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-stone-400">Current balance</p>
                  <p className="text-2xl font-black text-amber-600">
                    ₹{selected.wallet}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                    Amount to add (₹)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="500"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Cash received / UPI ref"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                  />
                </div>
                <button
                  onClick={topup}
                  disabled={saving || !amount}
                  className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-all disabled:opacity-50"
                >
                  {saving ? "Processing..." : "Credit Wallet"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
