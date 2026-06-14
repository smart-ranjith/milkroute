import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminHelpers() {
  const [helpers, setHelpers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", password: "" });

  const fetchHelpers = async () => {
    const snap = await getDocs(collection(db, "helpers"));
    setHelpers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchHelpers();
  }, []);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const addHelper = async () => {
    if (!form.name || !form.phone || !form.password) return;
    setSaving(true);
    await addDoc(collection(db, "helpers"), {
      name: form.name.trim(),
      phone: form.phone.trim(),
      password: form.password,
      active: true,
      createdAt: new Date().toISOString(),
    });
    setForm({ name: "", phone: "", password: "" });
    setModal(false);
    setSaving(false);
    fetchHelpers();
  };

  const toggleActive = async (h) => {
    await updateDoc(doc(db, "helpers", h.id), { active: !h.active });
    fetchHelpers();
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Helpers 🚴</h2>
        <button
          onClick={() => setModal(true)}
          className="bg-amber-100 text-amber-700 border border-amber-200 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-amber-200 transition-all"
        >
          + Add
        </button>
      </div>

      <div className="bg-purple-50 border border-purple-100 rounded-2xl p-3">
        <p className="text-xs text-purple-700 font-semibold">
          🔒 Helpers can only view today's delivery list and mark delivered. No
          wallet or customer data access.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : helpers.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">🚴</p>
          <p className="font-semibold text-stone-700">No helpers yet</p>
          <p className="text-sm text-stone-400 mt-1">
            Add delivery helpers with limited access
          </p>
        </div>
      ) : (
        helpers.map((h) => (
          <div
            key={h.id}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-stone-800">{h.name}</p>
                <p className="text-xs text-stone-400 mt-0.5">{h.phone}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    h.active
                      ? "bg-green-100 text-green-700"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {h.active ? "Active" : "Inactive"}
                </span>
                <button
                  onClick={() => toggleActive(h)}
                  className={`text-xs font-semibold underline ${
                    h.active ? "text-red-400" : "text-teal-500"
                  }`}
                >
                  {h.active ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setModal(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">Add Delivery Helper</h3>
              <button
                onClick={() => setModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {[
                { label: "Name", key: "name", type: "text", ph: "Helper name" },
                {
                  label: "Phone",
                  key: "phone",
                  type: "tel",
                  ph: "Phone number",
                },
                {
                  label: "Password",
                  key: "password",
                  type: "password",
                  ph: "Set password",
                },
              ].map(({ label, key, type, ph }) => (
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
                onClick={addHelper}
                disabled={saving || !form.name || !form.phone || !form.password}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Helper"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
