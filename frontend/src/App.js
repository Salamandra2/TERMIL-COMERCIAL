import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Layout } from "@/components/Layout";
import Login from "@/pages/Login";
import Pos from "@/pages/Pos";
import Products from "@/pages/Products";
import Customers from "@/pages/Customers";
import Invoices from "@/pages/Invoices";
import Dashboard from "@/pages/Dashboard";
import Employees from "@/pages/Employees";
import StockEntries from "@/pages/StockEntries";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";

const Protected = ({ children }) => {
  const { user } = useAuth();
  if (user === null)
    return <div className="p-10 mono text-sm text-zinc-500">A carregar sessão...</div>;
  if (user === false) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (user && user.role !== "admin") return <Navigate to="/pdv" replace />;
  return <Protected>{children}</Protected>;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/pdv" element={<Protected><Pos /></Protected>} />
          <Route path="/produtos" element={<AdminRoute><Products /></AdminRoute>} />
          <Route path="/entradas" element={<AdminRoute><StockEntries /></AdminRoute>} />
          <Route path="/clientes" element={<Protected><Customers /></Protected>} />
          <Route path="/faturas" element={<Protected><Invoices /></Protected>} />
          <Route path="/relatorios" element={<Protected><Reports /></Protected>} />
          <Route path="/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/funcionarios" element={<AdminRoute><Employees /></AdminRoute>} />
          <Route path="/configuracao" element={<AdminRoute><Settings /></AdminRoute>} />
          <Route path="*" element={<Navigate to="/pdv" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
