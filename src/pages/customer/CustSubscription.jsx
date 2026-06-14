import { useState, useEffect } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustSubscription({ customer, setCustomer }) {
  const [products, setProducts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editSlot, setEditSlot] = useState("morning");
  const [selProduct, setSelProduct] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      const [prodSnap, tplSnap] = await Promise.all([
        getDocs(collection(db, "products")),
        getDocs(collection(db, "templates")),
      ]);
      setProducts(
        prodSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.active),
      );
      setTemplates(tplSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    };
    fetchData();
  }, []);

  const slotLocked = (slot) => {
    const mins = new Date().getHours() * 60 + new Date().getMinutes();
    if (slot === "morning") return mins >= 270 && mins < 1020;
    return mins >= 1020 || mins < 270;
  };

  const saveToFirebase = async (newSub) => {
    await updateDoc(doc(db, "customers", customer.id), { sub: newSub });
    const updated = { ...customer, sub: newSub };
    setCustomer(updated);
    localStorage.setItem("customer", JSON.stringify(updated));
  };

  const applyTemplate = async (tpl) => {
    setSaving(true);
    await saveToFirebase(tpl.items);
    setSaving(false);
  };

  const addItem = async () => {
    if (!selProduct) return;
    setSaving(true);
    const existing = (customer.sub || []).findIndex(
      (s) => s.productId === selProduct && s.slot === editSlot,
    );
    let newSub = [...(customer.sub || [])];
    if (existing >= 0) {
      newSub[existing] = {
        ...newSub[existing],
        qty: newSub[existing].qty + Number(qty),
      };
    } else {
      newSub.push({ productId: selProduct, slot: editSlot, qty: Number(qty) });
    }
    await saveToFirebase(newSub);
    setModal(false);
    setSelProduct("");
    setQty(1);
    setSaving(false);
  };

  const removeItem = async (productId, slot) => {
    const newSub = (customer.sub || []).filter(
      (s) => !(s.productId === productId && s.slot === slot),
    );
    await saveToFirebase(newSub);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">My Orders</h2>
        <button
          onClick={() => setModal(true)}
          className="bg-amber-100 text-amber-700 border border-amber-200 font-semibold px-4 py-2 rounded-xl text-sm"
        >
          + Add Item
        </button>
      </div>

      {/* Templates */}
      {templates.length > 0 && (customer.sub || []).length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
          <p className="font-bold text-blue-700 text-sm mb-3">
            💡 Quick-start plans
          </p>
          <div className="flex flex-col gap-2">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => applyTemplate(t)}
                disabled={saving}
                className="bg-white border border-blue-200 rounded-xl p-3 text-left hover:border-blue-400 transition-all"
              >
                <p className="font-bold text-stone-800 text-sm">{t.name}</p>
                <p className="text-xs text-amber-600 font-semibold">
                  ₹{t.dailyTotal}/day
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Morning slot */}
      {["morning", "evening"].map((slot) => {
        const items = (customer.sub || []).filter((s) => s.slot === slot);
        const locked = slotLocked(slot);
        return (
          <div
            key={slot}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
          >
            <div className="flex justify-between items-center mb-3">
              <p className="font-black text-sm text-stone-800">
                {slot === "morning" ? "🌅 Morning Slot" : "🌆 Evening Slot"}
                <span className="text-stone-400 font-normal text-xs ml-2">
                  {slot === "morning" ? "5:00 AM" : "5:00 PM"}
                </span>
              </p>
              {locked ? (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  🔒 Locked
                </span>
              ) : (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-100 text-green-700">
                  ✏️ Open
                </span>
              )}
            </div>
            {locked && (
              <p className="text-xs text-amber-600 bg-amber-50 rounded-lg p-2 mb-3">
                Orders locked — being prepared for delivery
              </p>
            )}
            {items.length === 0 ? (
              <p className="text-stone-400 text-sm text-center py-3">
                Nothing scheduled for this slot
              </p>
            ) : (
              items.map((s, i) => {
                const p = products.find((x) => x.id === s.productId);
                return p ? (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2 border-b border-stone-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-stone-800">
                        {p.name}{" "}
                        <span className="text-stone-400">{p.unit}</span>
                      </p>
                      <p className="text-xs text-stone-400">
                        ₹{p.price} × {s.qty} = ₹{p.price * s.qty}
                      </p>
                    </div>
                    {!locked && (
                      <button
                        onClick={() => removeItem(s.productId, slot)}
                        className="text-red-400 hover:text-red-600 text-xl leading-none ml-3"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ) : null;
              })
            )}
          </div>
        );
      })}

      {/* Add item modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Add Item</h3>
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
                  Slot
                </label>
                <select
                  value={editSlot}
                  onChange={(e) => setEditSlot(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                >
                  <option value="morning">🌅 Morning (5 AM)</option>
                  <option value="evening">🌆 Evening (5 PM)</option>
                </select>
              </div>
              {slotLocked(editSlot) && (
                <p className="text-amber-600 text-sm bg-amber-50 p-3 rounded-xl">
                  ⚠️ This slot is locked. Changes take effect tomorrow.
                </p>
              )}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                  Product
                </label>
                <select
                  value={selProduct}
                  onChange={(e) => setSelProduct(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                >
                  <option value="">Choose product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.unit} — ₹{p.price}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                  Quantity
                </label>
                <input
                  type="number"
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value) || 1)}
                  min={1}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <button
                onClick={addItem}
                disabled={saving || !selProduct}
                className="w-full bg-amber-600 text-white font-semibold py-3 rounded-xl hover:bg-amber-700 transition-all disabled:opacity-50"
              >
                {saving ? "Saving..." : "Add to Subscription"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Cancel / Pause buttons */}
      {(customer.sub || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 space-y-3">
          <p className="font-black text-sm text-stone-800">
            Manage Subscription
          </p>

          {/* Pause indefinitely */}
          {!customer.pausedIndefinitely && (
            <button
              onClick={async () => {
                if (
                  !window.confirm(
                    "Pause your subscription indefinitely? Deliveries stop but wallet is safe.",
                  )
                )
                  return;
                await updateDoc(doc(db, "customers", customer.id), {
                  pausedIndefinitely: true,
                });
                const updated = { ...customer, pausedIndefinitely: true };
                setCustomer(updated);
                localStorage.setItem("customer", JSON.stringify(updated));
              }}
              className="w-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold py-3 rounded-xl hover:bg-amber-100 transition-all text-sm"
            >
              ⏸️ Pause Subscription Indefinitely
            </button>
          )}

          {/* Resume */}
          {customer.pausedIndefinitely && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-sm font-bold text-amber-700 mb-2">
                ⏸️ Subscription Paused
              </p>
              <p className="text-xs text-stone-500 mb-3">
                Deliveries are paused. Your wallet balance is safe.
              </p>
              <button
                onClick={async () => {
                  await updateDoc(doc(db, "customers", customer.id), {
                    pausedIndefinitely: false,
                  });
                  const updated = { ...customer, pausedIndefinitely: false };
                  setCustomer(updated);
                  localStorage.setItem("customer", JSON.stringify(updated));
                }}
                className="w-full bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 transition-all text-sm"
              >
                ▶️ Resume Subscription
              </button>
            </div>
          )}

          {/* Cancel */}
          {!customer.subscriptionCancelled && (
            <button
              onClick={async () => {
                if (
                  !window.confirm(
                    `Cancel subscription? Your ₹${customer.wallet} balance will be kept safe on hold.`,
                  )
                )
                  return;
                await updateDoc(doc(db, "customers", customer.id), {
                  subscriptionCancelled: true,
                  sub: [],
                  cancelledAt: new Date().toISOString(),
                });
                const updated = {
                  ...customer,
                  subscriptionCancelled: true,
                  sub: [],
                };
                setCustomer(updated);
                localStorage.setItem("customer", JSON.stringify(updated));
              }}
              className="w-full bg-red-50 text-red-600 border border-red-200 font-semibold py-3 rounded-xl hover:bg-red-100 transition-all text-sm"
            >
              ❌ Cancel Subscription
            </button>
          )}

          {/* Cancelled state */}
          {customer.subscriptionCancelled && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-sm font-bold text-red-600 mb-1">
                ❌ Subscription Cancelled
              </p>
              <p className="text-xs text-stone-500 mb-3">
                Your ₹{customer.wallet} balance is on hold. Contact admin for
                refund or reactivation.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
