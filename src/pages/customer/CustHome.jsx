import { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustHome({ customer, setCustomer }) {
  const [products, setProducts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [skipping, setSkipping] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const [showRating, setShowRating] = useState(() => {
    const rated = localStorage.getItem(`rated_${customer.id}_${today}`);
    return !rated;
  });

  useEffect(() => {
    const fetchData = async () => {
      const [prodSnap, annSnap] = await Promise.all([
        getDocs(collection(db, "products")),
        getDocs(collection(db, "announcements")),
      ]);
      setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setAnnouncements(
        annSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.date < b.date ? 1 : -1))
          .slice(0, 3),
      );
      setLoading(false);
    };
    fetchData();
  }, []);

  const dailySpend = (c) =>
    (c.sub || []).reduce((s, i) => {
      const p = products.find((x) => x.id === i.productId);
      return s + (p ? p.price * i.qty : 0);
    }, 0);

  const daysLeft = (c) => {
    const spend = dailySpend(c);
    return spend === 0 ? null : Math.floor(c.wallet / spend);
  };

  const balStatus = (days) => {
    if (days === null) return "none";
    if (days >= 7) return "safe";
    if (days >= 3) return "warn";
    return "crit";
  };

  const isVacation =
    customer.vacation?.from &&
    today >= customer.vacation.from &&
    today <= customer.vacation.to;

  const toggleSkip = async (slot) => {
    setSkipping(true);
    const current = customer.skipTomorrow?.[slot] || false;
    const updated = {
      ...customer,
      skipTomorrow: { ...customer.skipTomorrow, [slot]: !current },
    };
    await updateDoc(doc(db, "customers", customer.id), {
      skipTomorrow: updated.skipTomorrow,
    });
    setCustomer(updated);
    localStorage.setItem("customer", JSON.stringify(updated));
    setSkipping(false);
  };

  const submitRating = async (rating) => {
    await addDoc(collection(db, "ratings"), {
      customerId: customer.id,
      milkId: customer.milkId,
      name: customer.name,
      rating,
      date: today,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(`rated_${customer.id}_${today}`, "true");
    setShowRating(false);
  };

  const changeQty = async (productId, slot, delta) => {
    const newSub = (customer.sub || []).map((s) => {
      if (s.productId === productId && s.slot === slot) {
        const newQty = Math.max(1, s.qty + delta);
        return { ...s, qty: newQty };
      }
      return s;
    });
    await updateDoc(doc(db, "customers", customer.id), { sub: newSub });
    const updated = { ...customer, sub: newSub };
    setCustomer(updated);
    localStorage.setItem("customer", JSON.stringify(updated));
  };

  const days = daysLeft(customer);
  const status = balStatus(days);
  const spend = dailySpend(customer);
  const morningItems = (customer.sub || []).filter((s) => s.slot === "morning");
  const eveningItems = (customer.sub || []).filter((s) => s.slot === "evening");

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-xs text-stone-400 font-medium">Good morning</p>
          <h2 className="text-xl font-black text-stone-800">
            {customer.name} 👋
          </h2>
        </div>
        <div className="text-right">
          <p className="text-xs text-stone-400">{customer.milkId}</p>
          <p className="text-xs text-stone-500">
            {customer.apartmentName} · {customer.flat}
          </p>
        </div>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-xs font-bold text-amber-600 mb-2">
            📢 Announcements
          </p>
          {announcements.map((a) => (
            <p key={a.id} className="text-sm text-stone-700">
              {a.text}
            </p>
          ))}
        </div>
      )}

      {/* Vacation banner */}
      {isVacation && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">🏖️</span>
          <div>
            <p className="font-bold text-blue-700 text-sm">
              Vacation Mode Active
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Deliveries paused till{" "}
              {new Date(customer.vacation.to + "T00:00:00").toLocaleDateString(
                "en-IN",
                {
                  day: "2-digit",
                  month: "short",
                },
              )}
            </p>
          </div>
        </div>
      )}

      {/* Paused indefinitely banner */}
      {customer.pausedIndefinitely && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">⏸️</span>
          <div>
            <p className="font-bold text-amber-700 text-sm">
              Subscription Paused
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Go to Orders tab to resume
            </p>
          </div>
        </div>
      )}

      {/* Cancelled banner */}
      {customer.subscriptionCancelled && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">❌</span>
          <div>
            <p className="font-bold text-red-600 text-sm">
              Subscription Cancelled
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Wallet ₹{customer.wallet} on hold. Contact admin.
            </p>
          </div>
        </div>
      )}

      {/* Wallet card */}
      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white shadow-lg">
        <p className="text-amber-100 text-xs font-semibold">Wallet Balance</p>
        <p className="text-4xl font-black mt-1">₹{customer.wallet}</p>
        <div className="mt-3 h-1.5 rounded-full bg-amber-400/40">
          <div
            className="h-full rounded-full bg-white transition-all"
            style={{ width: `${Math.min(100, ((days || 0) / 14) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <p className="text-amber-100 text-xs">
            {spend > 0 ? `₹${spend}/day` : "No active subscription"}
          </p>
          <p className="text-white text-xs font-bold">
            {days !== null ? `${days} days left` : ""}
          </p>
        </div>
      </div>

      {/* Balance alerts */}
      {status === "warn" && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">⚠️</span>
          <div>
            <p className="font-bold text-amber-700 text-sm">
              Balance running low — {days} days left
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Please recharge to avoid delivery interruption
            </p>
          </div>
        </div>
      )}
      {status === "crit" && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3">
          <span className="text-xl">🚨</span>
          <div>
            <p className="font-bold text-red-600 text-sm">
              Critical — less than {(days || 0) + 1} day left!
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Recharge immediately to continue deliveries
            </p>
          </div>
        </div>
      )}

      {/* Rating */}
      {showRating && (customer.sub || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4">
          <p className="font-black text-sm text-stone-800 mb-1">
            ⭐ How was today's delivery?
          </p>
          <p className="text-xs text-stone-400 mb-3">
            Your feedback helps us improve
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => submitRating("good")}
              className="flex-1 bg-green-50 border border-green-200 text-green-700 font-bold py-3 rounded-xl hover:bg-green-100 transition-all text-lg"
            >
              👍 Good
            </button>
            <button
              onClick={() => submitRating("bad")}
              className="flex-1 bg-red-50 border border-red-200 text-red-600 font-bold py-3 rounded-xl hover:bg-red-100 transition-all text-lg"
            >
              👎 Bad
            </button>
          </div>
        </div>
      )}

      {/* Today's delivery */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">
          📦 Today's Delivery
        </p>

        {/* Morning */}
        {morningItems.length > 0 && (
          <div className="bg-amber-50 rounded-xl p-3 mb-3">
            <div className="flex justify-between items-center mb-2">
              <p className="text-xs font-bold text-amber-600">
                🌅 Morning — 5:00 AM
              </p>
              <button
                onClick={() => toggleSkip("morning")}
                disabled={skipping}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-all ${
                  customer.skipTomorrow?.morning
                    ? "bg-red-100 text-red-600"
                    : "bg-stone-100 text-stone-500 hover:bg-amber-100 hover:text-amber-700"
                }`}
              >
                {customer.skipTomorrow?.morning
                  ? "⏭️ Skipping"
                  : "Skip tomorrow"}
              </button>
            </div>
            {morningItems.map((s, i) => {
              const p = products.find((x) => x.id === s.productId);
              return p ? (
                <div
                  key={i}
                  className="flex justify-between items-center py-1.5"
                >
                  <span className="text-sm">
                    {p.name} {p.unit}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => changeQty(s.productId, "morning", -1)}
                      className="w-7 h-7 bg-amber-100 text-amber-700 rounded-full font-bold text-lg flex items-center justify-center hover:bg-amber-200"
                    >
                      −
                    </button>
                    <span className="font-bold text-sm w-4 text-center">
                      {s.qty}
                    </span>
                    <button
                      onClick={() => changeQty(s.productId, "morning", 1)}
                      className="w-7 h-7 bg-amber-100 text-amber-700 rounded-full font-bold text-lg flex items-center justify-center hover:bg-amber-200"
                    >
                      +
                    </button>
                    <span className="text-xs text-stone-400 w-10 text-right">
                      ₹{p.price * s.qty}
                    </span>
                  </div>
                </div>
              ) : null;
            })}
          </div>
        )}

        {/* Evening */}
        {eveningItems.length > 0 && (
          <div className="bg-purple-50 rounded-xl p-3">
            <div className="flex justify-between items-center mb-2">
              <p className="text-xs font-bold text-purple-600">
                🌆 Evening — 5:00 PM
              </p>
              <button
                onClick={() => toggleSkip("evening")}
                disabled={skipping}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-all ${
                  customer.skipTomorrow?.evening
                    ? "bg-red-100 text-red-600"
                    : "bg-stone-100 text-stone-500 hover:bg-purple-100 hover:text-purple-700"
                }`}
              >
                {customer.skipTomorrow?.evening
                  ? "⏭️ Skipping"
                  : "Skip tomorrow"}
              </button>
            </div>
            {eveningItems.map((s, i) => {
              const p = products.find((x) => x.id === s.productId);
              return p ? (
                <div
                  key={i}
                  className="flex justify-between items-center py-1.5"
                >
                  <span className="text-sm">
                    {p.name} {p.unit}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => changeQty(s.productId, "evening", -1)}
                      className="w-7 h-7 bg-purple-100 text-purple-700 rounded-full font-bold text-lg flex items-center justify-center hover:bg-purple-200"
                    >
                      −
                    </button>
                    <span className="font-bold text-sm w-4 text-center">
                      {s.qty}
                    </span>
                    <button
                      onClick={() => changeQty(s.productId, "evening", 1)}
                      className="w-7 h-7 bg-purple-100 text-purple-700 rounded-full font-bold text-lg flex items-center justify-center hover:bg-purple-200"
                    >
                      +
                    </button>
                    <span className="text-xs text-stone-400 w-10 text-right">
                      ₹{p.price * s.qty}
                    </span>
                  </div>
                </div>
              ) : null;
            })}
          </div>
        )}

        {customer.sub?.length === 0 && (
          <p className="text-center text-stone-400 text-sm py-4">
            No subscription yet. Go to Orders to subscribe.
          </p>
        )}
      </div>
    </div>
  );
}
