import { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminReports() {
  const [customers, setCustomers] = useState([]);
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

  const fetchAll = async () => {
    const [custSnap, txnSnap] = await Promise.all([
      getDocs(collection(db, "customers")),
      getDocs(collection(db, "transactions")),
    ]);
    setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setTransactions(txnSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const fmtMonth = (m) =>
    new Date(m + "-01T00:00:00").toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

  const monthTxns = transactions.filter((t) => t.date?.startsWith(selMonth));

  const revenue = monthTxns
    .filter((t) => t.type === "debit")
    .reduce((s, t) => s + t.amount, 0);

  const topups = monthTxns
    .filter((t) => t.type === "credit")
    .reduce((s, t) => s + t.amount, 0);

  const custBills = customers
    .filter((c) => c.active)
    .map((c) => {
      const ct = monthTxns.filter((t) => t.customerId === c.id);
      const debited = ct
        .filter((t) => t.type === "debit")
        .reduce((s, t) => s + t.amount, 0);
      const credited = ct
        .filter((t) => t.type === "credit")
        .reduce((s, t) => s + t.amount, 0);
      return { ...c, debited, credited };
    })
    .filter((c) => c.debited > 0 || c.credited > 0)
    .sort((a, b) => b.debited - a.debited);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">
        Monthly Reports 📋
      </h2>

      {/* Month selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
          Select Month
        </label>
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
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 rounded-2xl p-4 text-center">
              <p className="text-xs text-stone-400">Revenue</p>
              <p className="text-3xl font-black text-green-600">₹{revenue}</p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-4 text-center">
              <p className="text-xs text-stone-400">Top-ups</p>
              <p className="text-3xl font-black text-blue-600">₹{topups}</p>
            </div>
          </div>

          {/* Customer bills */}
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
            <p className="font-black text-sm text-stone-800 mb-3">
              Customer Bills — {fmtMonth(selMonth)}
            </p>
            {custBills.length === 0 ? (
              <p className="text-stone-400 text-sm text-center py-4">
                No transactions this month
              </p>
            ) : (
              custBills.map((c) => (
                <div
                  key={c.id}
                  className="flex justify-between items-center py-3 border-b border-stone-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-stone-800">
                      {c.name}
                    </p>
                    <p className="text-xs text-stone-400">{c.milkId}</p>
                  </div>
                  <div className="text-right">
                    {c.debited > 0 && (
                      <p className="text-xs text-red-500 font-semibold">
                        -₹{c.debited} delivered
                      </p>
                    )}
                    {c.credited > 0 && (
                      <p className="text-xs text-green-600 font-semibold">
                        +₹{c.credited} paid
                      </p>
                    )}
                    <p className="text-xs text-stone-400 mt-0.5">
                      Balance: ₹{c.wallet}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
