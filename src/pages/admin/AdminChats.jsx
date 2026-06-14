import { useState, useEffect, useRef } from "react";
import {
  collection,
  getDocs,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminChats() {
  const [tab, setTab] = useState("customers");
  const [customers, setCustomers] = useState([]);
  const [helpers, setHelpers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchAll = async () => {
      const [custSnap, helperSnap] = await Promise.all([
        getDocs(collection(db, "customers")),
        getDocs(collection(db, "helpers")),
      ]);
      setCustomers(
        custSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((c) => c.active),
      );
      setHelpers(
        helperSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((h) => h.active),
      );
    };
    fetchAll();
  }, []);

  useEffect(() => {
    if (!selected) return;
    const chatId =
      selectedType === "helper" ? `helper_${selected.id}` : selected.id;
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("ts", "asc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [selected, selectedType]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const openChat = (person, type) => {
    setSelected(person);
    setSelectedType(type);
    setMessages([]);
  };

  const send = async () => {
    if (!msg.trim() || !selected) return;
    setSending(true);
    const chatId =
      selectedType === "helper" ? `helper_${selected.id}` : selected.id;
    await addDoc(collection(db, "chats", chatId, "messages"), {
      from: "admin",
      text: msg.trim(),
      ts: Date.now(),
    });
    await setDoc(
      doc(db, "chats", chatId),
      {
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

  const renderInbox = (list, type) =>
    list.length === 0 ? (
      <div className="text-center py-12">
        <p className="text-4xl mb-3">💬</p>
        <p className="font-semibold text-stone-700">
          No {type === "helper" ? "helpers" : "customers"} yet
        </p>
      </div>
    ) : (
      list.map((person) => (
        <div
          key={person.id}
          onClick={() => openChat(person, type)}
          className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-stone-800">{person.name}</p>
              <p className="text-xs text-stone-400">
                {type === "helper"
                  ? "🚴 Helper"
                  : `${person.milkId} · ${person.flat}`}
              </p>
            </div>
            <span className="text-stone-300 text-xl">›</span>
          </div>
        </div>
      ))
    );

  return (
    <div className="p-4 space-y-4">
      {!selected ? (
        <>
          <h2 className="text-2xl font-black text-stone-800 pt-2">Chats 💬</h2>

          {/* Tabs */}
          <div className="flex gap-2 bg-stone-100 p-1 rounded-xl">
            {[
              { id: "customers", l: "🧑‍🤝‍🧑 Customers" },
              { id: "helpers", l: "🚴 Helpers" },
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

          {tab === "customers"
            ? renderInbox(customers, "customer")
            : renderInbox(helpers, "helper")}
        </>
      ) : (
        <div className="flex flex-col h-[calc(100vh-140px)]">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => {
                setSelected(null);
                setMessages([]);
              }}
              className="text-stone-400 hover:text-stone-600 text-lg"
            >
              ‹
            </button>
            <div>
              <p className="font-bold text-stone-800">{selected.name}</p>
              <p className="text-xs text-stone-400">
                {selectedType === "helper"
                  ? "🚴 Delivery Helper"
                  : selected.milkId}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 bg-stone-50 rounded-2xl p-3">
            {messages.length === 0 && (
              <div className="text-center py-10">
                <p className="text-stone-400 text-sm">
                  No messages yet. Say hi!
                </p>
              </div>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.from === "admin" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                    m.from === "admin"
                      ? "bg-teal-500 text-white rounded-br-sm"
                      : "bg-white border border-stone-100 text-stone-800 rounded-bl-sm"
                  }`}
                >
                  <p className="text-sm">{m.text}</p>
                  <p
                    className={`text-xs mt-1 ${m.from === "admin" ? "text-teal-100" : "text-stone-400"}`}
                  >
                    {fmtTime(m.ts)}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="flex gap-2 mt-3">
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
            <button
              onClick={send}
              disabled={sending || !msg.trim()}
              className="bg-teal-600 text-white font-semibold px-4 py-2.5 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50 text-sm"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
