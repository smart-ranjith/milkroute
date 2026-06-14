import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";

function genMilkId() {
  return "MLK-" + String(Math.floor(10000 + Math.random() * 89999));
}

export default function CustSignup() {
  const navigate = useNavigate();
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    apartmentId: "",
    flat: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const fetchApartments = async () => {
      const q = query(
        collection(db, "apartments"),
        where("active", "==", true),
      );
      const snapshot = await getDocs(q);
      setApartments(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    };
    fetchApartments();
  }, []);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSignup = async () => {
    if (
      !form.name ||
      !form.phone ||
      !form.apartmentId ||
      !form.flat ||
      !form.password
    )
      return setError("All fields are required");
    if (form.password !== form.confirmPassword)
      return setError("Passwords don't match");
    if (form.phone.length !== 10)
      return setError("Enter a valid 10-digit phone number");

    setLoading(true);
    setError("");

    try {
      const existing = query(
        collection(db, "customers"),
        where("phone", "==", form.phone),
      );
      const check = await getDocs(existing);
      if (!check.empty) return setError("Phone number already registered");

      const apt = apartments.find((a) => a.id === form.apartmentId);
      await addDoc(collection(db, "customers"), {
        milkId: genMilkId(),
        name: form.name,
        phone: form.phone,
        apartmentId: form.apartmentId,
        apartmentName: apt?.name || "",
        flat: form.flat,
        password: form.password,
        wallet: 0,
        active: true,
        note: "",
        sub: [],
        vacation: null,
        skipTomorrow: { morning: false, evening: false },
        joined: new Date().toISOString().split("T")[0],
      });

      setSuccess(true);
      setTimeout(() => navigate("/customer/login"), 2000);
    } catch (err) {
      setError("Something went wrong. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-amber-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <button
          onClick={() => navigate("/customer/login")}
          className="text-stone-400 text-sm mb-6 hover:text-stone-600"
        >
          ← Back
        </button>

        <div className="text-center mb-8">
          <div className="text-5xl mb-3">✨</div>
          <h2 className="text-2xl font-black text-amber-600">Create Account</h2>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 flex flex-col gap-4">
          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl text-center">
              {error}
            </p>
          )}
          {success && (
            <p className="text-green-600 text-sm bg-green-50 p-3 rounded-xl text-center">
              ✅ Account created! Redirecting to login...
            </p>
          )}

          {[
            {
              label: "Full Name",
              key: "name",
              type: "text",
              ph: "Your full name",
            },
            {
              label: "Phone Number",
              key: "phone",
              type: "tel",
              ph: "9876543210",
            },
            {
              label: "Flat / House Number",
              key: "flat",
              type: "text",
              ph: "A-204",
            },
            {
              label: "Password",
              key: "password",
              type: "password",
              ph: "Create password",
            },
            {
              label: "Confirm Password",
              key: "confirmPassword",
              type: "password",
              ph: "Confirm password",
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
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
              />
            </div>
          ))}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
              Apartment
            </label>
            <select
              value={form.apartmentId}
              onChange={update("apartmentId")}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm appearance-none"
            >
              <option value="">
                {apartments.length === 0
                  ? "No apartments — contact admin"
                  : "Select apartment"}
              </option>
              {apartments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleSignup}
            disabled={loading || success}
            className="w-full bg-amber-600 text-white font-semibold py-3 rounded-xl hover:bg-amber-700 transition-all disabled:opacity-50 mt-2"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  );
}
