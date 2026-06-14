import { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  doc,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

const MORNING = "morning";
const EVENING = "evening";

export default function AdminOrders() {
  const [slot, setSlot] = useState(MORNING);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [delivering, setDelivering] = useState(false);
  const [stockLimit, setStockLimit] = useState("");
  const [editingStock, setEditingStock] = useState(false);
  const [savingStock, setSavingStock] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const fetchAll = async () => {
    const [custSnap, prodSnap, aptSnap, delSnap, holSnap] = await Promise.all([
      getDocs(collection(db, "customers")),
      getDocs(collection(db, "products")),
      getDocs(collection(db, "apartments")),
      getDocs(query(collection(db, "deliveries"), where("date", "==", today))),
      getDocs(collection(db, "holidays")),
    ]);
    setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setApartments(aptSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setDeliveries(delSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setHolidays(holSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

    // Load stock limit
    const settingsRef = doc(db, "settings", "stockLimit");
    const settingsSnap = await getDoc(settingsRef);
    if (settingsSnap.exists()) {
      setStockLimit(settingsSnap.data().limit || "");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const saveStockLimit = async () => {
    setSavingStock(true);
    await updateDoc(doc(db, "settings", "stockLimit"), {
      limit: Number(stockLimit),
    }).catch(async () => {
      await addDoc(collection(db, "settings"), {
        limit: Number(stockLimit),
      });
    });
    setSavingStock(false);
    setEditingStock(false);
  };

  const isHoliday = holidays.find((h) => h.date === today);

  const slotCustomers = customers.filter((c) => {
    if (!c.active) return false;
    if (c.subscriptionCancelled) return false;
    if (c.pausedIndefinitely) return false;
    if (c.vacation?.from && today >= c.vacation.from && today <= c.vacation.to)
      return false;
    if (c.skipTomorrow?.[slot]) return false;
    return (c.sub || []).some((s) => s.slot === slot);
  });

  const isDone = (cid) =>
    deliveries.some((d) => d.customerId === cid && d.slot === slot && d.done);

  const getTotal = (c) =>
    (c.sub || [])
      .filter((s) => s.slot === slot)
      .reduce((sum, s) => {
        const p = products.find((x) => x.id === s.productId);
        return sum + (p ? p.price * s.qty : 0);
      }, 0);

  const getTotalQty = () =>
    slotCustomers.reduce((sum, c) => {
      return (
        sum +
        (c.sub || [])
          .filter((s) => s.slot === slot)
          .reduce((s2, i) => s2 + i.qty, 0)
      );
    }, 0);

  const totalQty = getTotalQty();
  const stockWarning = stockLimit && totalQty > Number(stockLimit);

  const deliver = async (c) => {
    setDelivering(true);
    const items = (c.sub || []).filter((s) => s.slot === slot);
    const total = getTotal(c);
    await addDoc(collection(db, "deliveries"), {
      customerId: c.id,
      milkId: c.milkId,
      slot,
      date: today,
      items,
      total,
      done: true,
      deliveredAt: new Date().toISOString(),
    });
    await updateDoc(doc(db, "customers", c.id), {
      wallet: c.wallet - total,
    });
    await addDoc(collection(db, "transactions"), {
      customerId: c.id,
      milkId: c.milkId,
      type: "debit",
      amount: total,
      reason: `${slot === MORNING ? "Morning" : "Evening"} delivery`,
      date: today,
      createdAt: new Date().toISOString(),
    });
    setDelivering(false);
    setSelected(null);
    fetchAll();
  };

  const totalRevenue = slotCustomers
    .filter((c) => isDone(c.id))
    .reduce((s, c) => s + getTotal(c), 0);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">
        Today's Orders
      </h2>

      {/* Holiday */}
      {isHoliday && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
          <p className="font-bold text-blue-700">
            🎉 {isHoliday.name} — No deliveries today
          </p>
        </div>
      )}

      {/* Stock limit setting */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <div className="flex justify-between items-center">
          <div>
            <p className="font-bold text-sm text-stone-800">
              📦 Daily Stock Capacity
            </p>
            <p className="text-xs text-stone-400 mt-0.5">
              {stockLimit ? `Set to ${stockLimit} units` : "Not set"}
            </p>
          </div>
          <button
            onClick={() => setEditingStock(true)}
            className="text-xs text-amber-600 font-bold underline"
          >
            {stockLimit ? "Edit" : "Set"}
          </button>
        </div>
        {editingStock && (
          <div className="flex gap-2 mt-3">
            <input
              type="number"
              value={stockLimit}
              onChange={(e) => setStockLimit(e.target.value)}
              placeholder="e.g. 50"
              className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              onClick={saveStockLimit}
              disabled={savingStock}
              className="bg-teal-600 text-white font-semibold px-4 py-2 rounded-xl text-sm hover:bg-teal-700 disabled:opacity-50"
            >
              {savingStock ? "..." : "Save"}
            </button>
            <button
              onClick={() => setEditingStock(false)}
              className="text-stone-400 text-sm px-2"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Stock warning */}
      {stockWarning && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">⚠️</span>
          <div>
            <p className="font-bold text-red-600 text-sm">Low Stock Warning!</p>
            <p className="text-xs text-stone-500 mt-0.5">
              Today's orders need {totalQty} units but stock is set to{" "}
              {stockLimit}. Please arrange more stock before delivery.
            </p>
          </div>
        </div>
      )}

      {/* Slot toggle */}
      <div className="flex gap-2 bg-stone-100 p-1 rounded-xl">
        {[
          { s: MORNING, l: "🌅 Morning" },
          { s: EVENING, l: "🌆 Evening" },
        ].map(({ s, l }) => (
          <button
            key={s}
            onClick={() => setSlot(s)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
              slot === s
                ? "bg-white shadow-sm text-amber-600"
                : "text-stone-500"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="bg-amber-50 rounded-xl p-3 flex justify-between">
        <span className="text-sm font-semibold text-amber-700">
          {slotCustomers.length} customers · {totalQty} units
        </span>
        <span className="text-sm font-bold text-amber-700">
          Collected: ₹{totalRevenue}
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : isHoliday ? null : slotCustomers.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">✅</p>
          <p className="font-semibold text-stone-700">
            No customers for this slot
          </p>
        </div>
      ) : (
        slotCustomers.map((c) => {
          const done = isDone(c.id);
          const apt = apartments.find((a) => a.id === c.apartmentId);
          const total = getTotal(c);
          return (
            <div
              key={c.id}
              onClick={() => !done && setSelected(c)}
              className={`bg-white rounded-2xl border border-stone-100 shadow-sm p-4 ${
                !done ? "cursor-pointer hover:shadow-md transition-shadow" : ""
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-bold text-stone-800">{c.name}</p>
                    {done && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                        ✓ Delivered
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400">
                    {c.milkId} · {apt?.name} · {c.flat}
                  </p>
                  {c.note && (
                    <p className="text-xs text-amber-600 mt-1 italic">
                      📝 {c.note}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-black text-amber-600">₹{total}</p>
                  <p className="text-xs text-stone-400">Wallet: ₹{c.wallet}</p>
                </div>
              </div>
              {!done && (
                <div className="mt-2 pt-2 border-t border-stone-50">
                  {(c.sub || [])
                    .filter((s) => s.slot === slot)
                    .map((s, i) => {
                      const p = products.find((x) => x.id === s.productId);
                      return p ? (
                        <span key={i} className="text-xs text-stone-500 mr-3">
                          {p.name} {p.unit} ×{s.qty}
                        </span>
                      ) : null;
                    })}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Confirm Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Confirm Delivery</h3>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="bg-stone-50 rounded-xl p-4 mb-4">
              <div className="flex justify-between mb-2">
                <p className="font-bold">{selected.name}</p>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                  {selected.milkId}
                </span>
              </div>
              <p className="text-xs text-stone-400 mb-3">
                {apartments.find((a) => a.id === selected.apartmentId)?.name} ·{" "}
                {selected.flat}
              </p>
              {(selected.sub || [])
                .filter((s) => s.slot === slot)
                .map((s, i) => {
                  const p = products.find((x) => x.id === s.productId);
                  return p ? (
                    <div key={i} className="flex justify-between text-sm py-1">
                      <span>
                        {p.name} {p.unit} ×{s.qty}
                      </span>
                      <span className="font-semibold">₹{p.price * s.qty}</span>
                    </div>
                  ) : null;
                })}
              <div className="border-t border-stone-200 mt-2 pt-2 flex justify-between font-black">
                <span>Total Deduction</span>
                <span className="text-amber-600">₹{getTotal(selected)}</span>
              </div>
              <p className="text-xs text-stone-400 mt-1">
                Wallet: ₹{selected.wallet} → ₹
                {selected.wallet - getTotal(selected)} after
              </p>
            </div>
            {selected.note && (
              <div className="bg-amber-50 rounded-xl p-3 mb-4 text-sm text-amber-700">
                📝 {selected.note}
              </div>
            )}
            <button
              onClick={() => deliver(selected)}
              disabled={delivering}
              className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-all disabled:opacity-50"
            >
              {delivering
                ? "Processing..."
                : `✓ Mark Delivered — Deduct ₹${getTotal(selected)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
