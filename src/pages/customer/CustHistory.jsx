import { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustHistory({ customer }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selMonth, setSelMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const months = [];
  const now = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toISOString().slice(0, 7));
  }

  useEffect(() => {
    const fetchTxns = async () => {
      const q = query(
        collection(db, "transactions"),
        where("customerId", "==", customer.id),
      );
      const snap = await getDocs(q);
      setTransactions(
        snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.date < b.date ? 1 : -1)),
      );
      setLoading(false);
    };
    fetchTxns();
  }, []);

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const fmtMonth = (m) =>
    new Date(m + "-01T00:00:00").toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

  const monthTxns = transactions.filter((t) => t.date?.startsWith(selMonth));

  const monthDebit = monthTxns
    .filter((t) => t.type === "debit")
    .reduce((s, t) => s + t.amount, 0);

  const monthCredit = monthTxns
    .filter((t) => t.type === "credit")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">History 📋</h2>

      {/* Month selector */}
      <select
        value={selMonth}
        onChange={(e) => setSelMonth(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm appearance-none"
      >
        {months.map((m) => (
          <option key={m} value={m}>
            {fmtMonth(m)}
          </option>
        ))}
      </select>

      {/* Monthly summary */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">
          📊 {fmtMonth(selMonth)} Summary
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-stone-400">Credited</p>
            <p className="text-xl font-black text-green-600">₹{monthCredit}</p>
          </div>
          <div className="bg-red-50 rounded-xl p-3 text-center">
            <p className="text-xs text-stone-400">Debited</p>
            <p className="text-xl font-black text-red-500">₹{monthDebit}</p>
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">Transactions</p>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : monthTxns.length === 0 ? (
          <p className="text-stone-400 text-sm text-center py-6">
            No transactions this month
          </p>
        ) : (
          monthTxns.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between py-3 border-b border-stone-50 last:border-0"
            >
              <div>
                <p className="text-sm font-medium text-stone-800">{t.reason}</p>
                <p className="text-xs text-stone-400">{fmtDate(t.date)}</p>
              </div>
              <span
                className={`text-sm font-black ${
                  t.type === "credit" ? "text-green-600" : "text-red-500"
                }`}
              >
                {t.type === "credit" ? "+" : "-"}₹{t.amount}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
