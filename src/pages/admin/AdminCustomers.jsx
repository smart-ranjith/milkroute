import { useState, useEffect } from "react";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const fetchAll = async () => {
    const [custSnap, prodSnap, aptSnap] = await Promise.all([
      getDocs(collection(db, "customers")),
      getDocs(collection(db, "products")),
      getDocs(collection(db, "apartments")),
    ]);
    setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setApartments(aptSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const toggleActive = async (c) => {
    await updateDoc(doc(db, "customers", c.id), { active: !c.active });
    fetchAll();
    setSelected(null);
  };

  const dailySpend = (c) =>
    (c.sub || []).reduce((s, i) => {
      const p = products.find((x) => x.id === i.productId);
      return s + (p ? p.price * i.qty : 0);
    }, 0);

  const daysLeft = (c) => {
    const spend = dailySpend(c);
    return spend === 0 ? null : Math.floor(c.wallet / spend);
  };

  const balColor = (days) => {
    if (days === null) return "text-stone-400";
    if (days >= 7) return "text-green-600";
    if (days >= 3) return "text-amber-600";
    return "text-red-500";
  };

  const filtered = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.milkId?.includes(search) ||
      c.phone?.includes(search)
  );

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Customers</h2>
        <span className="text-xs text-stone-400">{customers.length} total</span>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, MilkId or phone..."
        className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">👥</p>
          <p className="font-semibold text-stone-700">No customers found</p>
        </div>
      ) : (
        filtered.map((c) => {
          const apt = apartments.find((a) => a.id === c.apartmentId);
          const days = daysLeft(c);
          return (
            <div
              key={c.id}
              onClick={() => setSelected(c)}
              className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-bold text-stone-800">{c.name}</p>
                    {!c.active && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-500">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400">
                    {c.milkId} · {apt?.name || "—"} · {c.flat}
                  </p>
                  <p className="text-xs text-stone-400">{c.phone}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-lg text-stone-800">
                    ₹{c.wallet}
                  </p>
                  {days !== null && (
                    <p className={`text-xs font-semibold ${balColor(days)}`}>
                      {days} days
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black">{selected.name}</h3>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-500 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { label: "MilkId", value: selected.milkId },
                { label: "Phone", value: selected.phone },
                {
                  label: "Apartment",
                  value: apartments.find((a) => a.id === selected.apartmentId)?.name || "—",
                },
                { label: "Flat", value: selected.flat },
                { label: "Wallet", value: `₹${selected.wallet}` },
                { label: "Joined", value: selected.joined },
              ].map(({ label, value }) => (
                <div key={label} className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-stone-400">{label}</p>
                  <p className="font-bold text-stone-800 text-sm">{value}</p>
                </div>
              ))}
            </div>
            {selected.note && (
              <div className="bg-amber-50 rounded-xl p-3 mb-4">
                <p className="text-sm text-amber-700">📝 {selected.note}</p>
              </div>
            )}
            <p className="text-xs font-bold text-stone-400 uppercase mb-2">
              Subscription
            </p>
            {(selected.sub || []).length === 0 ? (
              <p className="text-sm text-stone-400">No active subscription</p>
            ) : (
              (selected.sub || []).map((s, i) => {
                const p = products.find((x) => x.id === s.productId);
                return p ? (
                  <div
                    key={i}
                    className="flex justify-between text-sm bg-stone-50 rounded-lg p-2.5 mb-1"
                  >
                    <span>
                      {p.name} {p.unit} ×{s.qty}
                    </span>
                    <span className="text-stone-400">
                      {s.slot === "morning" ? "🌅" : "🌆"} ₹
                      {p.price * s.qty}/day
                    </span>
                  </div>
                ) : null;
              })
            )}
            <button
              onClick={() => toggleActive(selected)}
              className={`w-full mt-4 font-semibold py-3 rounded-xl transition-all ${
                selected.active
                  ? "bg-red-50 text-red-600 border border-red-200"
                  : "bg-teal-600 text-white hover:bg-teal-700"
              }`}
            >
              {selected.active ? "Deactivate Customer" : "Activate Customer"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}