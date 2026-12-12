import { useEffect, useState } from "react";
import { api, kz } from "@/lib/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const METHOD_LABEL = { dinheiro: "Dinheiro", tpa: "TPA", express: "Express", fiado: "Fiado" };

const Card = ({ label, value, suffix = "Kz", testid, tone = "" }) => (
  <div className="bg-white border border-zinc-300 p-4" data-testid={testid}>
    <div className="mono text-[10px] uppercase tracking-widest text-zinc-500">{label}</div>
    <div className={`mono text-2xl font-bold mt-2 ${tone}`}>
      {value} <span className="text-xs font-medium">{suffix}</span>
    </div>
  </div>
);

export default function Dashboard() {
  const [d, setD] = useState(null);

  useEffect(() => {
    api.get("/reports/dashboard").then((r) => setD(r.data));
  }, []);

  if (!d) return <div className="p-6 mono text-sm text-zinc-500">A carregar indicadores...</div>;

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-3xl lg:text-4xl font-bold">Dashboard do Gestor</h1>
      <p className="text-sm text-zinc-500 mt-2">Indicadores em Kwanza (AOA)</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <Card label="Faturação hoje" value={kz(d.today_total)} testid="kpi-today" />
        <Card label="Faturação do mês" value={kz(d.month_total)} testid="kpi-month" />
        <Card
          label="Margem estimada"
          value={kz(d.estimated_profit)}
          testid="kpi-profit"
          tone="text-green-700"
        />
        <Card
          label="Total a receber (fiado)"
          value={kz(d.total_receivable)}
          testid="kpi-receivable"
          tone="text-red-600"
        />
        <Card label="Documentos emitidos" value={d.sales_count} suffix="" testid="kpi-count" />
        <Card label="Valor de stock (custo)" value={kz(d.stock_value)} testid="kpi-stock-value" />
        <Card
          label="Produtos em falta"
          value={d.low_stock_count}
          suffix="itens"
          testid="kpi-low-stock"
          tone="text-red-600"
        />
        <Card
          label="Validade próxima"
          value={d.expiring_count}
          suffix="itens"
          testid="kpi-expiring"
          tone="text-yellow-600"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-10">
        <div className="bg-white border border-zinc-300 p-5">
          <h2 className="text-lg font-bold">Faturação por dia</h2>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.daily}>
                <CartesianGrid stroke="#e4e4e7" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fontFamily: "JetBrains Mono" }} />
                <YAxis tick={{ fontSize: 10, fontFamily: "JetBrains Mono" }} />
                <Tooltip formatter={(v) => `${kz(v)} Kz`} />
                <Bar dataKey="total" fill="#09090b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-zinc-300 p-5">
          <h2 className="text-lg font-bold">Meios de pagamento</h2>
          <div className="mt-4 grid gap-2" data-testid="payment-methods-list">
            {d.payment_methods.map((m) => (
              <div key={m.method}>
                <div className="flex justify-between mono text-xs">
                  <span>{METHOD_LABEL[m.method] || m.method}</span>
                  <span className="font-bold">{kz(m.amount)} Kz</span>
                </div>
                <div className="h-2 bg-zinc-200 mt-1">
                  <div
                    className="h-2 bg-zinc-950"
                    style={{
                      width: `${
                        (m.amount /
                          Math.max(...d.payment_methods.map((x) => x.amount), 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {!d.payment_methods.length && (
              <div className="mono text-xs text-zinc-400">Sem vendas registadas.</div>
            )}
          </div>

          <h2 className="text-lg font-bold mt-8">Produtos mais vendidos</h2>
          <div className="mt-3 grid gap-1" data-testid="top-products-list">
            {d.top_products.map((p) => (
              <div key={p.name} className="mono text-xs flex justify-between border-b border-zinc-100 py-1">
                <span>{p.name}</span>
                <span className="font-bold">
                  {p.qty} · {kz(p.revenue)} Kz
                </span>
              </div>
            ))}
            {!d.top_products.length && (
              <div className="mono text-xs text-zinc-400">Sem dados.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}