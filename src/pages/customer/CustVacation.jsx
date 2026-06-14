import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustVacation({ customer, setCustomer }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const isActive =
    customer.vacation?.from &&
    today >= customer.vacation.from &&
    today <= customer.vacation.to;

  const isUpcoming = customer.vacation?.from && today < customer.vacation.from;

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const saveVacation = async () => {
    if (!from || !to || from > to) return;
    setSaving(true);
    const updated = { ...customer, vacation: { from, to } };
    await updateDoc(doc(db, "customers", customer.id), {
      vacation: { from, to },
    });
    setCustomer(updated);
    localStorage.setItem("customer", JSON.stringify(updated));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const clearVacation = async () => {
    const updated = { ...customer, vacation: null };
    await updateDoc(doc(db, "customers", customer.id), {
      vacation: null,
    });
    setCustomer(updated);
    localStorage.setItem("customer", JSON.stringify(updated));
    setFrom("");
    setTo("");
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">
        Vacation Mode 🏖️
      </h2>
      <p className="text-sm text-stone-500">
        Pause deliveries for a date range. No delivery, no wallet deduction
        during this period.
      </p>

      {/* Active vacation */}
      {isActive && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
          <p className="font-bold text-blue-700 text-sm">🏖️ Vacation Active</p>
          <p className="text-xs text-stone-500 mt-1">
            {fmtDate(customer.vacation.from)} → {fmtDate(customer.vacation.to)}
          </p>
          <button
            onClick={clearVacation}
            className="text-xs text-red-500 font-semibold mt-2 underline"
          >
            Cancel vacation
          </button>
        </div>
      )}

      {/* Upcoming vacation */}
      {isUpcoming && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="font-bold text-amber-700 text-sm">
            📅 Upcoming Vacation
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {fmtDate(customer.vacation.from)} → {fmtDate(customer.vacation.to)}
          </p>
          <button
            onClick={clearVacation}
            className="text-xs text-red-500 font-semibold mt-2 underline"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Set vacation */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-4">
          Set Vacation Dates
        </p>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
              From Date
            </label>
            <input
              type="date"
              value={from}
              min={today}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
              To Date
            </label>
            <input
              type="date"
              value={to}
              min={from || today}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
            />
          </div>
          {saved && (
            <p className="text-green-600 text-sm font-semibold">
              ✅ Vacation saved!
            </p>
          )}
          <button
            onClick={saveVacation}
            disabled={saving || !from || !to}
            className="w-full bg-amber-600 text-white font-semibold py-3 rounded-xl hover:bg-amber-700 transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Vacation"}
          </button>
        </div>
      </div>

      {/* Info box */}
      <div className="bg-stone-50 rounded-2xl p-4">
        <p className="text-xs font-bold text-stone-500 mb-2">How it works</p>
        <ul className="space-y-1.5">
          {[
            "No delivery during vacation dates",
            "Wallet won't be deducted",
            "Admin sees you as paused",
            "Auto-resumes after end date",
          ].map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 text-xs text-stone-500"
            >
              <span className="text-green-500">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
