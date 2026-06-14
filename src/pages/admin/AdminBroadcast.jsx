import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminBroadcast() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const fetchAnnouncements = async () => {
    const snap = await getDocs(collection(db, "announcements"));
    setAnnouncements(
      snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    await addDoc(collection(db, "announcements"), {
      text: text.trim(),
      date: new Date().toISOString().split("T")[0],
      target: "all",
      createdAt: new Date().toISOString(),
    });
    setText("");
    setSending(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2000);
    fetchAnnouncements();
  };

  const deleteAnn = async (id) => {
    await deleteDoc(doc(db, "announcements", id));
    fetchAnnouncements();
  };

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-black text-stone-800 pt-2">Broadcast 📢</h2>

      {/* Send box */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">
          Send to All Customers
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. No delivery tomorrow — holiday&#10;e.g. Price update from Dec 1st"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm resize-none"
        />
        {success && (
          <p className="text-green-600 text-sm font-semibold mt-2">
            ✅ Sent to all customers!
          </p>
        )}
        <button
          onClick={send}
          disabled={sending || !text.trim()}
          className="w-full mt-3 bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
        >
          {sending ? "Sending..." : "📢 Send to All Customers"}
        </button>
      </div>

      {/* Past announcements */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <p className="font-black text-sm text-stone-800 mb-3">
          Past Announcements
        </p>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : announcements.length === 0 ? (
          <p className="text-stone-400 text-sm text-center py-4">
            No announcements yet
          </p>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              className="py-3 border-b border-stone-50 last:border-0"
            >
              <p className="text-sm text-stone-800">{a.text}</p>
              <div className="flex justify-between items-center mt-1">
                <p className="text-xs text-stone-400">
                  {fmtDate(a.date)} · All customers
                </p>
                <button
                  onClick={() => deleteAnn(a.id)}
                  className="text-xs text-red-400 hover:text-red-600 font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
