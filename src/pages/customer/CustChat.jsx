import { useState, useEffect, useRef } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  orderBy,
  query,
  doc,
  setDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function CustChat({ customer }) {
  const [messages, setMessages] = useState([]);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const q = query(
      collection(db, "chats", customer.id, "messages"),
      orderBy("ts", "asc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!msg.trim()) return;
    setSending(true);
    const text = msg.trim();
    setMsg("");
    await addDoc(collection(db, "chats", customer.id, "messages"), {
      from: "customer",
      text,
      ts: Date.now(),
    });
    await setDoc(
      doc(db, "chats", customer.id),
      {
        customerId: customer.id,
        customerName: customer.name,
        milkId: customer.milkId,
        lastMessage: text,
        lastTs: Date.now(),
        unreadByAdmin: true,
      },
      { merge: true },
    );
    setSending(false);
  };

  const fmtTime = (ts) =>
    new Date(ts).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="p-4 border-b border-stone-100 bg-white">
        <h2 className="text-lg font-black text-stone-800">
          Chat with Milkman 💬
        </h2>
        <p className="text-xs text-stone-400 mt-0.5">
          Direct message to your delivery admin
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <p className="text-4xl mb-2">💬</p>
            <p className="text-stone-400 text-sm">No messages yet. Say hi!</p>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${
              m.from === "customer" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                m.from === "customer"
                  ? "bg-amber-500 text-white rounded-br-sm"
                  : "bg-white border border-stone-100 text-stone-800 rounded-bl-sm"
              }`}
            >
              <p className="text-sm">{m.text}</p>
              <p
                className={`text-xs mt-1 ${
                  m.from === "customer" ? "text-amber-100" : "text-stone-400"
                }`}
              >
                {fmtTime(m.ts)}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-stone-100 flex gap-2">
        <input
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button
          onClick={send}
          disabled={sending || !msg.trim()}
          className="bg-amber-500 text-white font-semibold px-4 py-2.5 rounded-xl hover:bg-amber-600 transition-all disabled:opacity-50 text-sm"
        >
          Send
        </button>
      </div>
    </div>
  );
}
