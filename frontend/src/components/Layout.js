import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Storefront,
  Package,
  UsersThree,
  Receipt,
  ChartLineUp,
  SignOut,
  Users,
  Truck,
  DownloadSimple,
  Gear,
} from "@phosphor-icons/react";

const items = [
  { to: "/pdv", label: "Frente de Caixa", icon: Storefront, key: "pdv" },
  { to: "/produtos", label: "Estoque", icon: Package, key: "produtos", adminOnly: true },
  { to: "/entradas", label: "Entradas", icon: Truck, key: "entradas", adminOnly: true },
  { to: "/clientes", label: "Clientes / Fiado", icon: UsersThree, key: "clientes" },
  { to: "/faturas", label: "Faturação", icon: Receipt, key: "faturas" },
  { to: "/relatorios", label: "Relatórios", icon: DownloadSimple, key: "relatorios" },
  { to: "/dashboard", label: "Dashboard", icon: ChartLineUp, key: "dashboard", adminOnly: true },
  { to: "/funcionarios", label: "Funcionários", icon: Users, key: "funcionarios", adminOnly: true },
  { to: "/configuracao", label: "Configuração", icon: Gear, key: "configuracao", adminOnly: true },
];

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const visible = items.filter((it) => !it.adminOnly || user?.role === "admin");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-zinc-100">
      <aside className="no-print lg:w-60 bg-zinc-950 text-white flex lg:flex-col shrink-0">
        <div className="hidden lg:block px-5 py-6 border-b border-zinc-800">
          <div className="text-lg font-extrabold tracking-tight leading-none">TERMIL COMERCIAL</div>
          <div className="mono text-[11px] text-zinc-400 mt-1">POS ANGOLA · AOA</div>
        </div>
        <nav className="flex lg:flex-col flex-1 overflow-x-auto">
          {visible.map((it) => (
            <NavLink
              key={it.key}
              to={it.to}
              data-testid={`nav-${it.key}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 text-sm whitespace-nowrap border-l-2 transition-colors ${
                  isActive
                    ? "bg-white text-zinc-950 border-white font-semibold"
                    : "border-transparent text-zinc-300 hover:bg-zinc-800"
                }`
              }
            >
              <it.icon size={20} weight="bold" />
              <span>{it.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="hidden lg:block p-4 border-t border-zinc-800">
          <div className="text-xs text-zinc-400">{user?.email}</div>
          <div className="mono text-[10px] uppercase text-zinc-500">{user?.role}</div>
          <button
            data-testid="logout-btn"
            onClick={async () => {
              await logout();
              nav("/login");
            }}
            className="mt-3 flex items-center gap-2 text-xs text-zinc-300 hover:text-white"
          >
            <SignOut size={16} weight="bold" /> Sair
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
};