import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Warning, Clock, PencilSimple, Plus } from "@phosphor-icons/react";

const EMPTY = {
  name: "",
  barcode: "",
  category: "Mercearia",
  cost_price: 0,
  sale_price: 0,
  stock: 0,
  min_stock: 5,
  iva_rate: 14,
  unit: "un",
  expiry_date: "",
};

export default function Products() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [products, setProducts] = useState([]);
  const [alerts, setAlerts] = useState({ low_stock: [], expiring: [] });
  const [form, setForm] = useState(null);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const [p, a] = await Promise.all([api.get("/products"), api.get("/products/alerts")]);
    setProducts(p.data);
    setAlerts(a.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          p.name.toLowerCase().includes(q.toLowerCase()) || (p.barcode || "").includes(q)
      ),
    [products, q]
  );

  const save = async () => {
    if (!form.name.trim()) return toast.error("O nome do produto é obrigatório");
    const num = (v) => parseFloat(v);
    for (const [key, label] of [
      ["cost_price", "Preço de custo"],
      ["sale_price", "Preço de venda"],
      ["stock", "Quantidade em estoque"],
      ["min_stock", "Estoque mínimo"],
    ]) {
      const v = form[key];
      if (v === "" || v === null) continue;
      if (Number.isNaN(num(v))) return toast.error(`${label}: valor inválido`);
      if (num(v) < 0) return toast.error(`${label} não pode ser negativo`);
    }
    if ((parseFloat(form.stock) || 0) < 0)
      return toast.error("Quantidade/Stock não pode ser negativo");
    if (
      form.sale_price !== "" &&
      form.cost_price !== "" &&
      parseFloat(form.sale_price) < parseFloat(form.cost_price)
    ) {
      const go = window.confirm(
        "Atenção: o preço de venda é INFERIOR ao preço de custo.\n\nVender abaixo do custo pode dar prejuízo.\n\nDeseja guardar mesmo assim?"
      );
      if (!go) return;
    }
    if (form.expiry_date && form.expiry_date < new Date().toISOString().slice(0, 10)) {
      return toast.error("Data de validade não pode ser anterior à data atual");
    }
    const body = {
      ...form,
      cost_price: parseFloat(form.cost_price) || 0,
      sale_price: parseFloat(form.sale_price) || 0,
      stock: parseFloat(form.stock) || 0,
      min_stock: parseFloat(form.min_stock) || 0,
      iva_rate: parseFloat(form.iva_rate) || 0,
      expiry_date: form.expiry_date || null,
    };
    try {
      if (form.id) await api.put(`/products/${form.id}`, body);
      else await api.post("/products", body);
      toast.success("Produto guardado");
      setForm(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const field = (label, key, type = "text") => (
    <div>
      <label className="text-[11px] font-semibold uppercase tracking-wide">{label}</label>
      <input
        data-testid={`product-${key}-input`}
        type={type}
        min={type === "number" && key !== "expiry_date" ? 0 : undefined}
        value={form[key] ?? ""}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
      />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">Estoque & Produtos</h1>
        {isAdmin && (
          <button
            data-testid="new-product-btn"
            onClick={() => setForm({ ...EMPTY })}
            className="ml-auto bg-zinc-950 text-white px-4 py-2 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-800"
          >
            <Plus size={16} weight="bold" /> Novo produto
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-6">
        <div className="bg-white border border-zinc-300 p-4" data-testid="low-stock-panel">
          <div className="flex items-center gap-2 font-bold text-red-600">
            <Warning size={18} weight="bold" /> Estoque baixo ({alerts.low_stock.length})
          </div>
          <div className="mt-3 grid gap-1 max-h-40 overflow-y-auto">
            {alerts.low_stock.map((p) => (
              <div key={p.id} className="mono text-xs flex justify-between">
                <span>{p.name}</span>
                <span className="font-bold">{p.stock} / min {p.min_stock}</span>
              </div>
            ))}
            {!alerts.low_stock.length && <div className="mono text-xs text-zinc-400">Sem alertas.</div>}
          </div>
        </div>
        <div className="bg-white border border-zinc-300 p-4" data-testid="expiring-panel">
          <div className="flex items-center gap-2 font-bold text-yellow-600">
            <Clock size={18} weight="bold" /> Validade próxima ({alerts.expiring.length})
          </div>
          <div className="mt-3 grid gap-1 max-h-40 overflow-y-auto">
            {alerts.expiring.map((p) => (
              <div key={p.id} className="mono text-xs flex justify-between">
                <span>{p.name}</span>
                <span className="font-bold">{p.expiry_date}</span>
              </div>
            ))}
            {!alerts.expiring.length && <div className="mono text-xs text-zinc-400">Sem alertas.</div>}
          </div>
        </div>
      </div>

      <input
        data-testid="product-search-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar produto ou código de barras"
        className="mt-6 w-full md:w-96 border-2 border-zinc-300 px-3 py-2 focus:border-zinc-950"
      />

      <div className="mt-4 bg-white border border-zinc-300 overflow-x-auto">
        <table className="w-full text-sm" data-testid="products-table">
          <thead className="bg-zinc-950 text-white text-left">
            <tr>
              <th className="px-3 py-2">Produto</th>
              <th className="px-3 py-2">EAN</th>
              <th className="px-3 py-2">Categoria</th>
              <th className="px-3 py-2 text-right">Custo</th>
              <th className="px-3 py-2 text-right">Venda</th>
              <th className="px-3 py-2 text-right">IVA</th>
              <th className="px-3 py-2 text-right">Stock</th>
              <th className="px-3 py-2">Validade</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr
                key={p.id}
                data-testid={`product-row-${p.id}`}
                className={i % 2 ? "bg-zinc-50" : "bg-white"}
              >
                <td className="px-3 py-2 font-semibold">{p.name}</td>
                <td className="px-3 py-2 mono text-xs">{p.barcode}</td>
                <td className="px-3 py-2">{p.category}</td>
                <td className="px-3 py-2 mono text-right">{kz(p.cost_price)}</td>
                <td className="px-3 py-2 mono text-right font-bold">{kz(p.sale_price)}</td>
                <td className="px-3 py-2 mono text-right">{p.iva_rate}%</td>
                <td
                  className={`px-3 py-2 mono text-right ${
                    p.stock <= p.min_stock ? "text-red-600 font-bold" : ""
                  }`}
                >
                  {p.stock} {p.unit}
                </td>
                <td className="px-3 py-2 mono text-xs">{p.expiry_date || "—"}</td>
                <td className="px-3 py-2 text-right">
                  {isAdmin && (
                    <button
                      data-testid={`edit-product-${p.id}`}
                      onClick={() => setForm({ ...p, expiry_date: p.expiry_date || "" })}
                      className="text-zinc-600 hover:text-zinc-950"
                    >
                      <PencilSimple size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl border border-zinc-300 p-6" data-testid="product-form">
            <h3 className="text-xl font-bold">{form.id ? "Editar produto" : "Novo produto"}</h3>
            <div className="grid md:grid-cols-3 gap-4 mt-4">
              <div className="md:col-span-2">{field("Nome", "name")}</div>
              {field("Código de barras (EAN)", "barcode")}
              {field("Categoria", "category")}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">Unidade</label>
                <select
                  data-testid="product-unit-input"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="un">Unidade</option>
                  <option value="kg">Peso (kg)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">Taxa de IVA</label>
                <select
                  data-testid="product-iva_rate-input"
                  value={form.iva_rate}
                  onChange={(e) => setForm({ ...form, iva_rate: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm bg-white"
                >
                  <option value={14}>Taxa Geral 14%</option>
                  <option value={7}>Taxa Reduzida 7%</option>
                  <option value={5}>Taxa Reduzida 5%</option>
                  <option value={0}>Isento 0%</option>
                </select>
              </div>
              {field("Preço de custo (AOA)", "cost_price", "number")}
              {field("Preço de venda (AOA)", "sale_price", "number")}
              {field("Quantidade em estoque", "stock", "number")}
              {field("Estoque mínimo", "min_stock", "number")}
              {field("Data de validade", "expiry_date", "date")}
            </div>
            <div className="flex gap-2 mt-6">
              <button
                data-testid="product-cancel-btn"
                onClick={() => setForm(null)}
                className="flex-1 border border-zinc-300 py-3 font-semibold"
              >
                Cancelar
              </button>
              <button
                data-testid="product-save-btn"
                onClick={save}
                className="flex-1 bg-zinc-950 text-white py-3 font-bold"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}