import { useState, useEffect } from "react";
import { collection, getDocs, addDoc, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustWallet({ customer, setCustomer }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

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

  useEffect(() => {
    fetchTxns();
  }, []);

  const sendRequest = async () => {
    if (!amount || isNaN(amount) || Number(amount) < 1) return;
    setSending(true);
    await addDoc(collection(db, "topupRequests"), {
      customerId: customer.id,
      milkId: customer.milkId,
      name: customer.name,
      amount: Number(amount),
      note: note.trim(),
      status: "pending",
      date: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
    });
    setSending(false);
    setSuccess(true);
    setAmount("");
    setNote("");
    setTimeout(() => {
      setSuccess(false);
      setModal(false);
    }, 2000);
  };

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthTxns = transactions.filter((t) => t.date?.startsWith(thisMonth));
  const monthDebit = monthTxns
    .filter((t) => t.type === "debit")
    .reduce((s, t) => s + t.amount, 0);
  const monthCredit = monthTxns
    .filter((t) => t.type === "credit")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">Wallet</h2>

      {/* Balance card */}
      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl p-5 text-white shadow-lg">
        <p className="text-teal-100 text-xs font-semibold">Current Balance</p>
        <p className="text-5xl font-black mt-1">₹{customer.wallet}</p>
        <button
          onClick={() => setModal(true)}
          className="mt-4 bg-white/20 hover:bg-white/30 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-all border border-white/30"
        >
          + Add Money
        </button>
      </div>

      {/* This month summary */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">This Month</p>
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
        <p className="font-black text-sm text-stone-800 mb-3">
          Transaction History
        </p>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-stone-400 text-sm text-center py-6">
            No transactions yet
          </p>
        ) : (
          transactions.map((t) => (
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

      {/* Top-up modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Add Money</h3>
              <button
                onClick={() => setModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            {success ? (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
                <p className="text-green-600 font-bold">
                  ✅ Request sent! Admin will confirm shortly.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-700">
                  📱 Send the amount via UPI to <strong>milkroute@upi</strong>{" "}
                  and submit the request. Admin will confirm within a few hours.
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                    Amount (₹)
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
                    placeholder="e.g. Paid via GPay"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                  />
                </div>
                <button
                  onClick={sendRequest}
                  disabled={sending || !amount}
                  className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Submit Top-up Request"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
