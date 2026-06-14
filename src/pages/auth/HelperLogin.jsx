import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../firebase/config";

export default function HelperLogin() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!phone || !password) return setError("All fields required");
    setLoading(true);
    setError("");
    try {
      const q = query(
        collection(db, "helpers"),
        where("phone", "==", phone),
        where("password", "==", password),
        where("active", "==", true),
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        setError("Invalid phone or password");
      } else {
        const helper = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
        localStorage.setItem("helper", JSON.stringify(helper));
        localStorage.setItem("helperLoginTime", Date.now().toString());
        navigate("/helper/orders");
      }
    } catch (err) {
      setError("Something went wrong. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-amber-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <button
          onClick={() => navigate("/")}
          className="text-stone-400 text-sm mb-6 hover:text-stone-600"
        >
          ← Back
        </button>

        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🚴</div>
          <h2 className="text-2xl font-black text-purple-600">Helper Login</h2>
          <p className="text-stone-400 text-sm mt-1">
            Delivery route access only
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 flex flex-col gap-4">
          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl text-center">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm"
            />
          </div>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-purple-600 text-white font-semibold py-3 rounded-xl hover:bg-purple-700 transition-all disabled:opacity-50 mt-2"
          >
            {loading ? "Logging in..." : "Login as Helper"}
          </button>

          <div className="bg-purple-50 rounded-xl p-3">
            <p className="text-xs text-purple-600 text-center">
              🔒 Helper accounts are created by admin only
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
