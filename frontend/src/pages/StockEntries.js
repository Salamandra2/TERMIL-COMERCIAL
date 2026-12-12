import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz, kzFull } from "@/lib/api";
import { Truck } from "@phosphor-icons/react";

const todayISO = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  product_id: "",
  quantity: "",
  cost_price: "",
  entry_date: "",
  supplier: "",
  notes: "",
};

export default function StockEntries() {
  const [products, setProducts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({ ...EMPTY });

  const load = useCallback(async () => {
    try {
      const [p, e] = await Promise.all([
        api.get("/products"),
        api.get("/stock/entries", { params: { limit: 200 } }),
      ]);
      setProducts(p.data);
      setEntries(e.data);
    } catch (err) {
      toast.error(errMsg(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected = useMemo(
    () => products.find((p) => p.id === form.product_id),
    [products, form.product_id]
  );
  const qty = parseFloat(form.quantity) || 0;
  const cost = parseFloat(form.cost_price) || 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.product_id) return toast.error("Selecione o produto");
    if (!(qty > 0)) return toast.error("Quantidade deve ser maior que zero");
    if (cost < 0 || form.cost_price === "") return toast.error("Informe o custo unitário");
    try {
      const { data } = await api.post("/stock/entries", {
        product_id: form.product_id,
        quantity: qty,
        cost_price: cost,
        entry_date: form.entry_date || null,
        supplier: form.supplier,
        notes: form.notes,
      });
      toast.success(`Entrada registada · ${data.product_name} (+${data.quantity})`);
      setForm({ ...EMPTY });
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const fieldCls =
    "mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950";
  const labelCls = "text-[11px] font-semibold uppercase tracking-wide";

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold flex items-center gap-3">
        <Truck size={28} weight="bold" /> Entradas de Mercadoria
      </h1>
      <p className="text-sm text-zinc-500 mt-1">
        Registar reposição de stock. O custo médio ponderado do produto é atualizado
        automaticamente.
      </p>

      <form
        onSubmit={submit}
        data-testid="entry-form"
        className="mt-6 bg-white border border-zinc-300 p-5"
      >
        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className={labelCls}>Produto</label>
            <select
              data-testid="entry-product-input"
              value={form.product_id}
              onChange={(e) =>
                setForm({
                  ...form,
                  product_id: e.target.value,
                  cost_price:
                    e.target.value && !form.cost_price
                      ? String(products.find((p) => p.id === e.target.value)?.cost_price ?? "")
                      : form.cost_price,
                })
              }
              className={fieldCls + " bg-white"}
            >
              <option value="">— Selecionar produto —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · stock {p.stock} {p.unit}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Quantidade</label>
            <input
              data-testid="entry-qty-input"
              type="number"
              step="any"
              min="0"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Custo unitário (AOA)</label>
            <input
              data-testid="entry-cost-input"
              type="number"
              step="any"
              min="0"
              value={form.cost_price}
              onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Data da entrada</label>
            <input
              data-testid="entry-date-input"
              type="date"
              value={form.entry_date}
              onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
              placeholder={todayISO()}
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Fornecedor (opcional)</label>
            <input
              data-testid="entry-supplier-input"
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              className={fieldCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Notas (opcional)</label>
            <input
              data-testid="entry-notes-input"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={fieldCls}
            />
          </div>
          <div className="flex items-end">
            <button
              data-testid="entry-submit-btn"
              type="submit"
              className="w-full bg-zinc-950 text-white px-4 py-2.5 font-bold hover:bg-zinc-800"
            >
              REGISTRAR ENTRADA
            </button>
          </div>
        </div>
        {selected && (
          <div className="mono text-xs text-zinc-500 mt-3">
            Custo atual: {kzFull(selected.cost_price)} · Stock atual: {selected.stock}{" "}
            {selected.unit} · Total desta entrada:{" "}
            <span className="font-bold">{kzFull(qty * cost)}</span>
          </div>
        )}
      </form>

      <h2 className="text-lg font-bold mt-8">Histórico de entradas</h2>
      <div className="mt-3 bg-white border border-zinc-300 overflow-x-auto">
        <table className="w-full text-sm" data-testid="entries-table">
          <thead className="bg-zinc-950 text-white text-left">
            <tr>
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">Produto</th>
              <th className="px-3 py-2 text-right">Qtd</th>
              <th className="px-3 py-2 text-right">Custo un.</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2">Fornecedor</th>
              <th className="px-3 py-2">Registado por</th>
              <th className="px-3 py-2">Notas</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((en, i) => (
              <tr
                key={en._id}
                data-testid={`entry-row-${en._id}`}
                className={i % 2 ? "bg-zinc-50" : ""}
              >
                <td className="px-3 py-2 mono text-xs">{en.entry_date}</td>
                <td className="px-3 py-2 font-semibold">{en.product_name}</td>
                <td className="px-3 py-2 mono text-right">+{en.quantity}</td>
                <td className="px-3 py-2 mono text-right">{kz(en.cost_price)}</td>
                <td className="px-3 py-2 mono text-right font-bold">{kz(en.total_cost)}</td>
                <td className="px-3 py-2 text-xs">{en.supplier || "—"}</td>
                <td className="px-3 py-2 mono text-xs">{en.user_email}</td>
                <td className="px-3 py-2 text-xs text-zinc-500">{en.notes || ""}</td>
              </tr>
            ))}
            {!entries.length && (
              <tr>
                <td colSpan={8} className="px-3 py-6 mono text-xs text-zinc-400">
                  Nenhuma entrada registada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
