import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz } from "@/lib/api";
import { Plus, PencilSimple, Money } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

const EMPTY = { name: "", phone: "", nif: "", credit_limit: 0 };

export default function Customers() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("dinheiro");
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    const { data } = await api.get("/customers");
    setCustomers(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    const body = { ...form, credit_limit: parseFloat(form.credit_limit) || 0 };
    try {
      if (form.id) await api.put(`/customers/${form.id}`, body);
      else await api.post("/customers", body);
      toast.success("Cliente guardado");
      setForm(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const openLedger = async (c) => {
    try {
      const { data } = await api.get(`/customers/${c.id}/ledger`);
      setLedger(data);
      setPayAmount("");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const registerPayment = async () => {
    try {
      const { data } = await api.post(`/customers/${ledger.customer.id}/payments`, {
        amount: parseFloat(payAmount) || 0,
        method: payMethod,
      });
      setReceipt(data);
      toast.success("Pagamento registado");
      await load();
      openLedger(ledger.customer);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">Clientes & Caderneta</h1>
        {isAdmin && (
          <button
            data-testid="new-customer-btn"
            onClick={() => setForm({ ...EMPTY })}
            className="ml-auto bg-zinc-950 text-white px-4 py-2 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-800"
          >
            <Plus size={16} weight="bold" /> Novo cliente
          </button>
        )}
      </div>

      <div className="mt-6 bg-white border border-zinc-300 overflow-x-auto">
        <table className="w-full text-sm" data-testid="customers-table">
          <thead className="bg-zinc-950 text-white text-left">
            <tr>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Telefone</th>
              <th className="px-3 py-2">NIF / BI</th>
              <th className="px-3 py-2 text-right">Limite (Kz)</th>
              <th className="px-3 py-2 text-right">Dívida (Kz)</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c, i) => (
              <tr key={c.id} data-testid={`customer-row-${c.id}`} className={i % 2 ? "bg-zinc-50" : ""}>
                <td className="px-3 py-2 font-semibold">{c.name}</td>
                <td className="px-3 py-2 mono text-xs">{c.phone}</td>
                <td className="px-3 py-2 mono text-xs">{c.nif}</td>
                <td className="px-3 py-2 mono text-right">{kz(c.credit_limit)}</td>
                <td
                  className={`px-3 py-2 mono text-right font-bold ${
                    c.balance > 0 ? "text-red-600" : ""
                  }`}
                >
                  {kz(c.balance)}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button
                    data-testid={`ledger-btn-${c.id}`}
                    onClick={() => openLedger(c)}
                    className="text-xs border border-zinc-300 px-2 py-1 mr-2 hover:bg-zinc-100"
                  >
                    Caderneta
                  </button>
                  {isAdmin && (
                    <button
                      data-testid={`edit-customer-${c.id}`}
                      onClick={() => setForm(c)}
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
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md border border-zinc-300 p-6" data-testid="customer-form">
            <h3 className="text-xl font-bold">{form.id ? "Editar cliente" : "Novo cliente"}</h3>
            {[
              ["Nome", "name"],
              ["Telefone", "phone"],
              ["NIF / Número de BI", "nif"],
              ["Limite de crédito (AOA)", "credit_limit"],
            ].map(([label, key]) => (
              <div key={key} className="mt-3">
                <label className="text-[11px] font-semibold uppercase tracking-wide">{label}</label>
                <input
                  data-testid={`customer-${key}-input`}
                  value={form[key] ?? ""}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
                />
              </div>
            ))}
            <div className="flex gap-2 mt-6">
              <button
                data-testid="customer-cancel-btn"
                onClick={() => setForm(null)}
                className="flex-1 border border-zinc-300 py-3 font-semibold"
              >
                Cancelar
              </button>
              <button
                data-testid="customer-save-btn"
                onClick={save}
                className="flex-1 bg-zinc-950 text-white py-3 font-bold"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {ledger && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl border border-zinc-300 my-6" data-testid="ledger-modal">
            <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold">{ledger.customer.name}</h3>
                <div className="mono text-xs text-zinc-500">
                  NIF {ledger.customer.nif || "—"} · Limite {kz(ledger.customer.credit_limit)} Kz
                </div>
              </div>
              <div className="text-right">
                <div className="mono text-[10px] uppercase text-zinc-500">Dívida atual</div>
                <div data-testid="ledger-balance" className="mono text-2xl font-bold text-red-600">
                  {kz(ledger.customer.balance)} Kz
                </div>
              </div>
            </div>

            <div className="p-6 grid gap-5">
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="text-[11px] font-semibold uppercase">Pagamento (Kz)</label>
                  <input
                    data-testid="ledger-payment-input"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="mono mt-1 border border-zinc-300 px-3 py-2 text-right w-40"
                  />
                </div>
                <select
                  data-testid="ledger-payment-method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="border border-zinc-300 px-3 py-2 bg-white text-sm"
                >
                  <option value="dinheiro">Dinheiro</option>
                  <option value="tpa">TPA</option>
                  <option value="express">Express</option>
                </select>
                <button
                  data-testid="ledger-payment-btn"
                  onClick={registerPayment}
                  className="bg-green-600 text-white px-4 py-2 font-bold flex items-center gap-2 hover:bg-green-700"
                >
                  <Money size={16} /> Liquidar
                </button>
              </div>

              <div>
                <h4 className="font-bold text-sm uppercase">Vendas a crédito</h4>
                <div className="mt-2 grid gap-1 max-h-40 overflow-y-auto">
                  {ledger.credit_sales.map((s) => (
                    <div key={s._id} className="mono text-xs flex justify-between border-b border-zinc-100 py-1">
                      <span>{s.doc_number} · {new Date(s.created_at).toLocaleDateString("pt-PT")}</span>
                      <span className="font-bold">{kz(s.credit_amount)} Kz</span>
                    </div>
                  ))}
                  {!ledger.credit_sales.length && (
                    <div className="mono text-xs text-zinc-400">Sem vendas a crédito.</div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm uppercase">Recibos de liquidação</h4>
                <div className="mt-2 grid gap-1 max-h-40 overflow-y-auto">
                  {ledger.receipts.map((r) => (
                    <div key={r._id} className="mono text-xs flex justify-between border-b border-zinc-100 py-1">
                      <span>{r.receipt_no} · {r.method}</span>
                      <span className="font-bold text-green-700">-{kz(r.amount)} Kz</span>
                    </div>
                  ))}
                  {!ledger.receipts.length && (
                    <div className="mono text-xs text-zinc-400">Sem pagamentos.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-200">
              <button
                data-testid="ledger-close-btn"
                onClick={() => setLedger(null)}
                className="w-full bg-zinc-950 text-white py-3 font-bold"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-xs border border-zinc-300" data-testid="payment-receipt">
            <div className="mono p-5 text-[12px]">
              <div className="text-center font-bold">RECIBO DE LIQUIDAÇÃO</div>
              <div className="border-t border-dashed border-zinc-400 my-3" />
              <div>Nº: {receipt.receipt_no}</div>
              <div>Cliente: {receipt.customer_name}</div>
              <div>Data: {new Date(receipt.created_at).toLocaleString("pt-PT")}</div>
              <div className="border-t border-dashed border-zinc-400 my-3" />
              <div className="flex justify-between font-bold">
                <span>VALOR PAGO</span>
                <span>{kz(receipt.amount)} Kz</span>
              </div>
              <div className="flex justify-between">
                <span>Saldo restante</span>
                <span>{kz(receipt.balance_after)} Kz</span>
              </div>
            </div>
            <div className="no-print flex gap-2 p-4 border-t border-zinc-200">
              <button onClick={() => window.print()} className="flex-1 border border-zinc-300 py-2">
                Imprimir
              </button>
              <button
                data-testid="close-payment-receipt"
                onClick={() => setReceipt(null)}
                className="flex-1 bg-zinc-950 text-white py-2 font-bold"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}