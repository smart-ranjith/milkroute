import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function AdminApartments() {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [notices, setNotices] = useState({});
  const [noticeText, setNoticeText] = useState("");
  const [noticeAptId, setNoticeAptId] = useState(null);

  const fetchApartments = async () => {
    const snap = await getDocs(collection(db, "apartments"));
    setApartments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchApartments();
  }, []);

  const addApartment = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await addDoc(collection(db, "apartments"), {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      active: true,
      createdAt: new Date().toISOString(),
    });
    setName("");
    setCode("");
    setModal(false);
    setSaving(false);
    fetchApartments();
  };

  const saveNotice = async (aptId) => {
    await updateDoc(doc(db, "apartments", aptId), {
      notice: noticeText.trim(),
    });
    setNoticeAptId(null);
    setNoticeText("");
    fetchApartments();
  };
  const toggleActive = async (apt) => {
    await updateDoc(doc(db, "apartments", apt.id), {
      active: !apt.active,
    });
    fetchApartments();
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center pt-2">
        <h2 className="text-2xl font-black text-stone-800">Apartments</h2>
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
      ) : apartments.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">🏢</p>
          <p className="font-semibold text-stone-700">No apartments yet</p>
          <p className="text-sm text-stone-400 mt-1">
            Add apartments so customers can sign up
          </p>
        </div>
      ) : (
        apartments.map((apt) => (
          <div
            key={apt.id}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4"
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-stone-800">{apt.name}</p>
                {apt.code && (
                  <p className="text-xs text-stone-400 mt-0.5">
                    Code: {apt.code}
                  </p>
                )}
                {apt.notice && (
                  <p className="text-xs text-amber-600 mt-1">📌 {apt.notice}</p>
                )}
                {noticeAptId === apt.id ? (
                  <div className="flex gap-2 mt-2">
                    <input
                      value={noticeText}
                      onChange={(e) => setNoticeText(e.target.value)}
                      placeholder="Type notice..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      onClick={() => saveNotice(apt.id)}
                      className="bg-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setNoticeAptId(apt.id);
                      setNoticeText(apt.notice || "");
                    }}
                    className="text-xs text-amber-600 font-semibold underline mt-1"
                  >
                    {apt.notice ? "Edit notice" : "+ Add notice"}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    apt.active
                      ? "bg-green-100 text-green-700"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {apt.active ? "Active" : "Inactive"}
                </span>
                <button
                  onClick={() => toggleActive(apt)}
                  className={`text-xs font-semibold underline ${
                    apt.active ? "text-red-400" : "text-teal-500"
                  }`}
                >
                  {apt.active ? "Deactivate" : "Activate"}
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
              <h3 className="text-lg font-black">Add Apartment</h3>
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
                  Apartment Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sunrise Block A"
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                  Short Code (optional)
                </label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. SBA"
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <button
                onClick={addApartment}
                disabled={saving || !name.trim()}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-all disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Apartment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
