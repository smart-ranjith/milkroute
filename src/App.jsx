import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import AdminLogin from "./pages/auth/AdminLogin";
import CustLogin from "./pages/auth/CustLogin";
import CustSignup from "./pages/auth/CustSignup";
import HelperLogin from "./pages/auth/HelperLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import CustomerLayout from "./pages/customer/CustomerLayout";
import HelperOrders from "./pages/helper/HelperOrders";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/customer/login" element={<CustLogin />} />
      <Route path="/customer/signup" element={<CustSignup />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/helper/login" element={<HelperLogin />} />
      <Route path="/admin/*" element={<AdminLayout />} />
      <Route path="/customer/*" element={<CustomerLayout />} />
      <Route path="/helper/orders" element={<HelperOrders />} />
    </Routes>
  );
}
