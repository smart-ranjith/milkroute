import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{
        background: "linear-gradient(145deg, #FFFAF3, #FFF5E6, #FEF3C7)",
      }}
    >
      {/* Staff access icon — top right */}
      <div className="fixed top-4 right-4 z-50">
        <button
          onClick={() => setMenuOpen((p) => !p)}
          className="w-10 h-10 bg-white rounded-full shadow-md flex items-center justify-center text-stone-400 hover:text-stone-600 border border-stone-100"
        >
          ⚙️
        </button>
        {menuOpen && (
          <div className="absolute right-0 mt-2 bg-white rounded-2xl shadow-xl border border-stone-100 overflow-hidden w-44">
            <button
              onClick={() => navigate("/admin/login")}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              <span>👨‍💼</span> Admin Login
            </button>
            <div className="border-t border-stone-100" />
            <button
              onClick={() => navigate("/helper/login")}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              <span>🚴</span> Helper Login
            </button>
          </div>
        )}
      </div>

      {/* Main customer content */}
      <div className="w-full max-w-sm text-center">
        <div className="w-24 h-24 bg-amber-100 rounded-3xl flex items-center justify-center mx-auto mb-6 text-6xl shadow-sm">
          🥛
        </div>
        <h1 className="text-5xl font-black text-stone-800 tracking-tight">
          MilkRoute
        </h1>
        <p className="text-stone-400 mt-2 text-base font-medium">
          Fresh. Daily. Delivered.
        </p>

        <div className="flex flex-col gap-3 mt-10">
          <button
            onClick={() => navigate("/customer/login")}
            className="w-full bg-amber-600 text-white font-black py-4 rounded-2xl text-lg hover:bg-amber-700 transition-all shadow-lg active:scale-95"
          >
            Login
          </button>
          <button
            onClick={() => navigate("/customer/signup")}
            className="w-full bg-white text-amber-600 font-black py-4 rounded-2xl text-lg border-2 border-amber-200 hover:border-amber-400 transition-all active:scale-95"
          >
            Sign Up
          </button>
        </div>

        <p className="text-stone-300 text-xs mt-10">MilkRoute v1.0</p>
      </div>
    </div>
  );
}
