import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminTemplates() {
  const [templates, setTemplates] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [items, setItems] = useState([
    { productId: "", slot: "morning", qty: 1 },
  ]);

  const fetchAll = async () => {
    const [tplSnap, prodSnap] = await Promise.all([
      getDocs(collection(db, "templates")),
      getDocs(collection(db, "products")),
    ]);
    setTemplates(tplSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setProducts(
      prodSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.active),
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const updateItem = (index, key, value) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
  };

  const addItem = () =>
    setItems((prev) => [...prev, { productId: "", slot: "morning", qty: 1 }]);

  const removeItem = (index) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  const getDailyTotal = () =>
    items.reduce((s, item) => {
      const p = products.find((x) => x.id === item.productId);
      return s + (p ? p.price * item.qty : 0);
    }, 0);

  const saveTemplate = async () => {
    if (!name.trim()) return;
    const validItems = items.filter((i) => i.productId);
    if (validItems.length === 0) return;
    setSaving(true);
    await addDoc(collection(db, "templates"), {
      name: name.trim(),
      items: validItems,
      dailyTotal: getDailyTotal(),
      createdAt: new Date().toISOString(),
    });
    setName("");
    setItems([{ productId: "", slot: "morning", qty: 1 }]);
    setModal(false);
    setSaving(false);
    fetchAll();
  };

  const deleteTemplate = async (id) => {
    await deleteDoc(doc(db, "templates", id));
    fetchAll();
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Templates 📋</h2>
        <button
          onClick={() => setModal(true)}
          className="bg-amber-100 text-amber-700 border border-amber-200 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-amber-200 transition-all"
        >
          + Add
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3">
        <p className="text-xs text-blue-700 font-semibold">
          💡 Templates are quick-start plans shown to new customers during
          signup. They can customise after applying.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">📋</p>
          <p className="font-semibold text-stone-700">No templates yet</p>
          <p className="text-sm text-stone-400 mt-1">
            Create plans like "Morning Basic" or "Family Pack"
          </p>
        </div>
      ) : (
        templates.map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
          >
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-bold text-stone-800">{t.name}</p>
                <p className="text-xs text-amber-600 font-semibold mt-0.5">
                  ₹{t.dailyTotal}/day
                </p>
              </div>
              <button
                onClick={() => deleteTemplate(t.id)}
                className="text-red-400 text-sm hover:text-red-600 font-semibold"
              >
                Delete
              </button>
            </div>
            {(t.items || []).map((item, i) => {
              const p = products.find((x) => x.id === item.productId);
              return p ? (
                <div
                  key={i}
                  className="flex justify-between text-xs text-stone-500 py-1 border-t border-stone-50"
                >
                  <span>
                    {p.name} {p.unit} ×{item.qty}
                  </span>
                  <span>
                    {item.slot === "morning" ? "🌅" : "🌆"} ₹
                    {p.price * item.qty}
                  </span>
                </div>
              ) : null;
            })}
          </div>
        ))
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Create Template</h3>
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
                  Template Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Morning Basic, Family Pack"
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>

              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Items
              </p>

              {items.map((item, index) => (
                <div
                  key={index}
                  className="bg-stone-50 rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-semibold text-stone-500">
                      Item {index + 1}
                    </p>
                    {items.length > 1 && (
                      <button
                        onClick={() => removeItem(index)}
                        className="text-red-400 text-xs hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <select
                    value={item.productId}
                    onChange={(e) =>
                      updateItem(index, "productId", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.unit} — ₹{p.price}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <select
                      value={item.slot}
                      onChange={(e) =>
                        updateItem(index, "slot", e.target.value)
                      }
                      className="flex-1 px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <option value="morning">🌅 Morning</option>
                      <option value="evening">🌆 Evening</option>
                    </select>
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) =>
                        updateItem(index, "qty", Number(e.target.value) || 1)
                      }
                      min={1}
                      className="w-16 px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 text-center"
                    />
                  </div>
                </div>
              ))}

              <button
                onClick={addItem}
                className="w-full border-2 border-dashed border-stone-200 text-stone-400 font-semibold py-2.5 rounded-xl text-sm hover:border-amber-400 hover:text-amber-600 transition-all"
              >
                + Add Another Item
              </button>

              {getDailyTotal() > 0 && (
                <div className="bg-amber-50 rounded-xl p-3 text-center">
                  <p className="text-sm font-black text-amber-700">
                    Daily total: ₹{getDailyTotal()}
                  </p>
                </div>
              )}

              <button
                onClick={saveTemplate}
                disabled={saving || !name.trim()}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Template"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
