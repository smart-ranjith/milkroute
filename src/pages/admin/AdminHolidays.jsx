import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminHolidays() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchHolidays = async () => {
    const snap = await getDocs(collection(db, "holidays"));
    setHolidays(
      snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.date > b.date ? 1 : -1)),
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const addHoliday = async () => {
    if (!date || !name.trim()) return;
    setSaving(true);
    await addDoc(collection(db, "holidays"), {
      date,
      name: name.trim(),
      createdAt: new Date().toISOString(),
    });
    setDate("");
    setName("");
    setModal(false);
    setSaving(false);
    fetchHolidays();
  };

  const deleteHoliday = async (id) => {
    await deleteDoc(doc(db, "holidays", id));
    fetchHolidays();
  };

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Holidays 📅</h2>
        <button
          onClick={() => setModal(true)}
          className="bg-amber-100 text-amber-700 border border-amber-200 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-amber-200 transition-all"
        >
          + Add
        </button>
      </div>

      <p className="text-sm text-stone-400">
        No deliveries or deductions on these dates.
      </p>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : holidays.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">📅</p>
          <p className="font-semibold text-stone-700">No holidays added yet</p>
          <p className="text-sm text-stone-400 mt-1">
            Add holidays to skip deliveries automatically
          </p>
        </div>
      ) : (
        holidays.map((h) => {
          const isPast = h.date < today;
          const isToday = h.date === today;
          return (
            <div
              key={h.id}
              className={`bg-white rounded-2xl border shadow-sm p-4 ${
                isToday
                  ? "border-blue-200 bg-blue-50"
                  : isPast
                    ? "border-stone-100 opacity-60"
                    : "border-stone-100"
              }`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-stone-800">{h.name}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {fmtDate(h.date)}
                    {isToday && (
                      <span className="ml-2 text-blue-600 font-bold">
                        Today
                      </span>
                    )}
                    {isPast && !isToday && (
                      <span className="ml-2 text-stone-400">Past</span>
                    )}
                  </p>
                </div>
                {!isPast && (
                  <button
                    onClick={() => deleteHoliday(h.id)}
                    className="text-red-400 text-sm hover:text-red-600 font-semibold"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Add Holiday</h3>
              <button
                onClick={() => setModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                  Holiday Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Diwali — No Delivery"
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <button
                onClick={addHoliday}
                disabled={saving || !date || !name.trim()}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Holiday"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
