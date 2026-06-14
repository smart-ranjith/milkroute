import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", unit: "", price: "" });

  const fetchProducts = async () => {
    const snap = await getDocs(collection(db, "products"));
    setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const addProduct = async () => {
    if (!form.name.trim() || !form.unit.trim() || !form.price) return;
    setSaving(true);
    await addDoc(collection(db, "products"), {
      name: form.name.trim(),
      unit: form.unit.trim(),
      price: Number(form.price),
      active: true,
      createdAt: new Date().toISOString(),
    });
    setForm({ name: "", unit: "", price: "" });
    setModal(false);
    setSaving(false);
    fetchProducts();
  };

  const toggleActive = async (p) => {
    await updateDoc(doc(db, "products", p.id), { active: !p.active });
    fetchProducts();
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Products</h2>
        <button
          onClick={() => setModal(true)}
          className="bg-amber-100 text-amber-700 border border-amber-200 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-amber-200 transition-all"
        >
          + Add
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">🥛</p>
          <p className="font-semibold text-stone-700">No products yet</p>
          <p className="text-sm text-stone-400 mt-1">
            Add your milk products and pricing
          </p>
        </div>
      ) : (
        products.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-stone-800">
                  {p.name}{" "}
                  <span className="text-stone-400 font-normal">{p.unit}</span>
                </p>
                <p className="text-xs text-stone-400 mt-0.5">
                  ₹{p.price} per unit
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    p.active
                      ? "bg-green-100 text-green-700"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {p.active ? "Active" : "Inactive"}
                </span>
                <p className="font-black text-amber-600">₹{p.price}</p>
                <button
                  onClick={() => toggleActive(p)}
                  className={`text-xs font-semibold underline ${
                    p.active ? "text-red-400" : "text-teal-500"
                  }`}
                >
                  {p.active ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Add Product</h3>
              <button
                onClick={() => setModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {[
                {
                  label: "Product Name",
                  key: "name",
                  ph: "e.g. Full Cream Milk",
                  type: "text",
                },
                {
                  label: "Unit",
                  key: "unit",
                  ph: "e.g. 500ml or 1L",
                  type: "text",
                },
                {
                  label: "Price (₹)",
                  key: "price",
                  ph: "e.g. 25",
                  type: "number",
                },
              ].map(({ label, key, ph, type }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                    {label}
                  </label>
                  <input
                    type={type}
                    value={form[key]}
                    onChange={update(key)}
                    placeholder={ph}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                  />
                </div>
              ))}
              <button
                onClick={addProduct}
                disabled={saving || !form.name || !form.unit || !form.price}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
