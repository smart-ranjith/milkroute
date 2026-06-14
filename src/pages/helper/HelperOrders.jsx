import { useState, useEffect, useRef } from "react";
import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  doc,
  updateDoc,
  onSnapshot,
  orderBy,
  setDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";
import { useNavigate } from "react-router-dom";

const MORNING = "morning";
const EVENING = "evening";

export default function HelperOrders() {
  const navigate = useNavigate();
  const [helper, setHelper] = useState(null);
  const [slot, setSlot] = useState(MORNING);
  const [tab, setTab] = useState("orders");
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [delivering, setDelivering] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const stored = localStorage.getItem("helper");
    const loginTime = localStorage.getItem("helperLoginTime");
    if (!stored || !loginTime) {
      navigate("/helper/login");
      return;
    }
    const daysDiff = (Date.now() - Number(loginTime)) / (1000 * 60 * 60 * 24);
    if (daysDiff > 30) {
      localStorage.removeItem("helper");
      localStorage.removeItem("helperLoginTime");
      navigate("/helper/login");
      return;
    }
    setHelper(JSON.parse(stored));
  }, []);

  useEffect(() => {
    const fetchAll = async () => {
      const [custSnap, prodSnap, aptSnap, delSnap, holSnap] = await Promise.all(
        [
          getDocs(collection(db, "customers")),
          getDocs(collection(db, "products")),
          getDocs(collection(db, "apartments")),
          getDocs(
            query(collection(db, "deliveries"), where("date", "==", today)),
          ),
          getDocs(collection(db, "holidays")),
        ],
      );
      setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setApartments(aptSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setDeliveries(delSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setHolidays(holSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    };
    fetchAll();
  }, []);

  useEffect(() => {
    if (!helper) return;
    const chatId = `helper_${helper.id}`;
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("ts", "asc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [helper]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMsg = async () => {
    if (!msg.trim() || !helper) return;
    setSending(true);
    const chatId = `helper_${helper.id}`;
    await addDoc(collection(db, "chats", chatId, "messages"), {
      from: "helper",
      text: msg.trim(),
      ts: Date.now(),
    });
    await setDoc(
      doc(db, "chats", chatId),
      {
        helperName: helper.name,
        lastMessage: msg.trim(),
        lastTs: Date.now(),
      },
      { merge: true },
    );
    setMsg("");
    setSending(false);
  };

  const fmtTime = (ts) =>
    new Date(ts).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const logout = () => {
    localStorage.removeItem("helper");
    localStorage.removeItem("helperLoginTime");
    navigate("/");
  };

  const isHoliday = holidays.find((h) => h.date === today);

  const slotCustomers = customers.filter((c) => {
    if (!c.active) return false;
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

  const deliver = async (c) => {
    setDelivering(c.id);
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
      deliveredBy: helper?.name || "helper",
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
      reason: `${slot === MORNING ? "Morning" : "Evening"} delivery by ${helper?.name || "helper"}`,
      date: today,
      createdAt: new Date().toISOString(),
    });
    setDeliveries((prev) => [
      ...prev,
      { customerId: c.id, slot, date: today, done: true },
    ]);
    setCustomers((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, wallet: x.wallet - total } : x)),
    );
    setDelivering(null);
  };

  return (
    <div className="flex flex-col h-screen bg-stone-50">
      {/* Top bar */}
      <div className="bg-white border-b border-stone-100 px-4 py-3 flex justify-between items-center">
        <div>
          <p className="font-black text-stone-800">
            🚴 {helper?.name || "Helper"}
          </p>
          <p className="text-xs text-stone-400">Delivery Helper</p>
        </div>
        <button
          onClick={logout}
          className="text-sm text-stone-400 hover:text-red-500 transition-colors"
        >
          Logout
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Tab toggle */}
        <div className="flex gap-2 bg-stone-100 p-1 rounded-xl">
          {[
            { id: "orders", l: "📦 Orders" },
            { id: "chat", l: "💬 Chat" },
          ].map(({ id, l }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                tab === id
                  ? "bg-white shadow-sm text-amber-600"
                  : "text-stone-500"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Chat tab */}
        {tab === "chat" && (
          <div className="flex flex-col h-[calc(100vh-200px)]">
            <div className="flex-1 overflow-y-auto space-y-3 bg-stone-50 rounded-2xl p-3">
              {messages.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-stone-400 text-sm">No messages yet</p>
                </div>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.from === "helper" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                      m.from === "helper"
                        ? "bg-purple-500 text-white rounded-br-sm"
                        : "bg-white border border-stone-100 text-stone-800 rounded-bl-sm"
                    }`}
                  >
                    <p className="text-sm">{m.text}</p>
                    <p
                      className={`text-xs mt-1 ${
                        m.from === "helper"
                          ? "text-purple-100"
                          : "text-stone-400"
                      }`}
                    >
                      {fmtTime(m.ts)}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="flex gap-2 mt-3">
              <input
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMsg()}
                placeholder="Message admin..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              <button
                onClick={sendMsg}
                disabled={sending || !msg.trim()}
                className="bg-purple-600 text-white font-semibold px-4 py-2.5 rounded-xl hover:bg-purple-700 disabled:opacity-50 text-sm"
              >
                Send
              </button>
            </div>
          </div>
        )}

        {/* Orders tab */}
        {tab === "orders" && (
          <>
            <h2 className="text-xl font-black text-stone-800">Today's Route</h2>

            {isHoliday && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="font-bold text-blue-700">
                  🎉 {isHoliday.name} — No deliveries today
                </p>
              </div>
            )}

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

            <div className="bg-amber-50 rounded-xl p-3 flex justify-between">
              <span className="text-sm font-semibold text-amber-700">
                {slotCustomers.length} customers
              </span>
              <span className="text-sm font-bold text-amber-700">
                {slotCustomers.filter((c) => isDone(c.id)).length} done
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
                const isDelivering = delivering === c.id;
                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-stone-800">{c.name}</p>
                        <p className="text-xs text-stone-400">
                          {apt?.name} · {c.flat}
                        </p>
                        {c.note && (
                          <p className="text-xs text-amber-600 mt-1 italic">
                            📝 {c.note}
                          </p>
                        )}
                      </div>
                      {done ? (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-100 text-green-700">
                          ✓ Done
                        </span>
                      ) : (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                          Pending
                        </span>
                      )}
                    </div>
                    {(c.sub || [])
                      .filter((s) => s.slot === slot)
                      .map((s, i) => {
                        const p = products.find((x) => x.id === s.productId);
                        return p ? (
                          <p key={i} className="text-xs text-stone-500">
                            {p.name} {p.unit} ×{s.qty}
                          </p>
                        ) : null;
                      })}
                    {!done && (
                      <button
                        onClick={() => deliver(c)}
                        disabled={isDelivering}
                        className="w-full mt-3 bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 transition-all disabled:opacity-50 text-sm"
                      >
                        {isDelivering
                          ? "Processing..."
                          : `✓ Mark Delivered — ₹${total}`}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}
