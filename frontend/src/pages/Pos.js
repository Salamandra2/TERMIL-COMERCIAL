import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz, kzFull } from "@/lib/api";
import { Receipt } from "@/components/Receipt";
import {
  printThermal,
  getAutoPrint,
  setAutoPrint,
} from "@/lib/escpos";
import { useCompany } from "@/lib/company";
import { MagnifyingGlass, Trash, Plus, Minus, Lock, LockOpen, ArrowsDownUp } from "@phosphor-icons/react";

const METHODS = [
  { key: "dinheiro", label: "Dinheiro", hot: "F2" },
  { key: "tpa", label: "TPA (Multicaixa)", hot: "F3" },
  { key: "express", label: "Express", hot: "F4" },
  { key: "fiado", label: "Fiado (Caderneta)", hot: "F7" },
];

export default function Pos() {
  const company = useCompany();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [session, setSession] = useState(null);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [docType, setDocType] = useState("fatura_recibo");
  const [payOpen, setPayOpen] = useState(false);
  const [amounts, setAmounts] = useState({});
  const [lastSale, setLastSale] = useState(null);
  const [cashModal, setCashModal] = useState(null); // open | close | movement
  const [cashValue, setCashValue] = useState("");
  const [cashReason, setCashReason] = useState("");
  const [autoPrint, setAutoPrintState] = useState(getAutoPrint());
  const searchRef = useRef(null);

  const load = useCallback(async () => {
    const [p, c, s] = await Promise.all([
      api.get("/products"),
      api.get("/customers"),
      api.get("/cash/current"),
    ]);
    setProducts(p.data);
    setCustomers(c.data);
    setSession(s.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = useMemo(
    () => cart.reduce((s, i) => s + i.qty * i.sale_price, 0),
    [cart]
  );
  const ivaTotal = useMemo(
    () =>
      cart.reduce(
        (s, i) => s + (i.qty * i.sale_price * i.iva_rate) / (100 + i.iva_rate),
        0
      ),
    [cart]
  );
  const paid = useMemo(
    () => Object.values(amounts).reduce((s, v) => s + (parseFloat(v) || 0), 0),
    [amounts]
  );
  const missing = Math.max(total - paid, 0);
  const change = Math.max(paid - total, 0);

  const filtered = useMemo(() => {
    if (!query.trim()) return products.slice(0, 24);
    const q = query.toLowerCase();
    return products
      .filter((p) => p.name.toLowerCase().includes(q) || (p.barcode || "").includes(q))
      .slice(0, 24);
  }, [products, query]);

  const addToCart = (p, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === p.id);
      if (idx >= 0 && p.unit !== "kg") {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
        return copy;
      }
      return [...prev, { ...p, qty }];
    });
    setQuery("");
    searchRef.current?.focus();
  };

  const handleSearchKey = async (e) => {
    if (e.key !== "Enter") return;
    const raw = query.trim();
    if (!raw) return;
    // formato peso: <codigo>*<peso>  ou  <codigo>*<peso>
    const [code, weight] = raw.split("*");
    const found =
      products.find((p) => p.barcode === code) ||
      filtered[0];
    if (!found) return toast.error("Produto não encontrado");
    const qty = weight ? parseFloat(weight.replace(",", ".")) : 1;
    if (!qty || qty <= 0) return toast.error("Peso inválido");
    addToCart(found, qty);
  };

  const changeQty = (id, delta) =>
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: Math.round((i.qty + delta) * 1000) / 1000 } : i))
        .filter((i) => i.qty > 0)
    );

  const setQty = (id, value) =>
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty: parseFloat(value) || 0 } : i)));

  const openPayment = (preset) => {
    if (!cart.length) return toast.error("Carrinho vazio");
    if (!session) return toast.error("Abra a caixa primeiro");
    setAmounts(preset ? { [preset]: total.toFixed(2) } : {});
    setPayOpen(true);
  };

  const finalize = async () => {
    const payments = Object.entries(amounts)
      .map(([method, v]) => ({ method, amount: parseFloat(v) || 0 }))
      .filter((p) => p.amount > 0);
    if (!payments.length) return toast.error("Informe o pagamento");
    try {
      const { data } = await api.post("/sales", {
        items: cart.map((i) => ({ product_id: i.id, qty: i.qty, unit_price: i.sale_price })),
        payments,
        customer_id: customerId || null,
        doc_type: docType,
        discount: 0,
      });
      setLastSale(data);
      setCart([]);
      setAmounts({});
      setPayOpen(false);
      setCustomerId("");
      toast.success(`Venda concluída · ${data.doc_number}`);
      if (getAutoPrint()) {
        printThermal(data, company).then((r) => {
          if (!r.ok && r.mode === "none")
            toast.info("Impressora térmica não conectada — use o botão Imprimir 80mm");
        });
      }
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F1") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "F2") {
        e.preventDefault();
        openPayment("dinheiro");
      } else if (e.key === "F3") {
        e.preventDefault();
        openPayment("tpa");
      } else if (e.key === "F4") {
        e.preventDefault();
        openPayment("express");
      } else if (e.key === "F7") {
        e.preventDefault();
        openPayment("fiado");
      } else if (e.key === "F9") {
        e.preventDefault();
        payOpen ? finalize() : openPayment(null);
      } else if (e.key === "Escape") {
        if (payOpen) setPayOpen(false);
        else if (cashModal) setCashModal(null);
        else setCart([]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cashAction = async () => {
    const value = parseFloat(cashValue) || 0;
    try {
      if (cashModal === "open") await api.post("/cash/open", { opening_amount: value });
      if (cashModal === "close") await api.post("/cash/close", { opening_amount: value });
      if (cashModal === "movement") {
        if (!(value > 0)) return toast.error("Informe um valor maior que zero");
        if (!cashReason.trim()) return toast.error("O motivo/descrição é obrigatório");
        await api.post("/cash/movement", { amount: value, reason: cashReason.trim() });
      }
      toast.success("Operação de caixa registada");
      setCashModal(null);
      setCashValue("");
      setCashReason("");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const thermalPrint = async () => {
    const r = await printThermal(lastSale, company);
    if (r.ok) toast.success("Enviado para a impressora térmica");
    else if (r.mode === "download")
      toast.info("Sem acesso USB — ficheiro .bin descarregado para a impressora");
    else toast.error("Nenhuma impressora térmica conectada. Ligue a impressora USB e tente novamente.");
  };

  const toggleAutoPrint = () => {
    const v = !autoPrint;
    setAutoPrintState(v);
    setAutoPrint(v);
  };

  return (
    <div className="h-full flex flex-col">
      <header className="no-print bg-white border-b border-zinc-300 px-4 py-3 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Frente de Caixa</h1>
        <div className="mono text-[11px] text-zinc-500 hidden md:block">
          F1 BUSCA · F2 DINHEIRO · F3 TPA · F4 EXPRESS · F7 FIADO · F9 PAGAR · ESC LIMPAR
        </div>
        <div className="ml-auto flex items-center gap-2">
          {session ? (
            <>
              <span
                data-testid="cash-status"
                className="mono text-xs bg-green-600 text-white px-2 py-1"
              >
                CAIXA ABERTA · {kz(session.expected_cash)} Kz
              </span>
              <button
                data-testid="cash-movement-btn"
                onClick={() => setCashModal("movement")}
                className="text-xs border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100 flex items-center gap-1"
              >
                <ArrowsDownUp size={14} /> SAÍDA
              </button>
              <button
                data-testid="cash-close-btn"
                onClick={() => setCashModal("close")}
                className="text-xs bg-zinc-950 text-white px-3 py-1.5 hover:bg-zinc-800 flex items-center gap-1"
              >
                <Lock size={14} /> Fechar caixa
              </button>
            </>
          ) : (
            <button
              data-testid="cash-open-btn"
              onClick={() => setCashModal("open")}
              className="text-sm bg-green-600 text-white px-4 py-2 font-semibold hover:bg-green-700 flex items-center gap-2"
            >
              <LockOpen size={16} /> Abrir caixa
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 min-h-0">
        <section className="lg:col-span-2 p-4 flex flex-col gap-4 min-h-0">
          <div className="relative">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
            <input
              ref={searchRef}
              data-testid="pos-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKey}
              placeholder="Código de barras, nome ou codigo*peso (ex: 6001234500042*1.5) — [F1]"
              className="w-full border-2 border-zinc-300 bg-white pl-11 pr-3 py-3 text-base focus:border-zinc-950"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p.id}
                data-testid={`product-card-${p.id}`}
                onClick={() => addToCart(p, p.unit === "kg" ? 1 : 1)}
                className="text-left bg-white border border-zinc-300 p-3 hover:border-zinc-950 hover:-translate-y-0.5 transition-transform"
              >
                <div className="text-sm font-semibold leading-tight line-clamp-2 h-9">{p.name}</div>
                <div className="mono text-[10px] text-zinc-500 mt-1">
                  {p.category} · {p.unit.toUpperCase()} · IVA {p.iva_rate}%
                </div>
                <div className="mono text-base font-bold mt-2">{kz(p.sale_price)} Kz</div>
                <div
                  className={`mono text-[10px] mt-1 ${
                    p.stock <= p.min_stock ? "text-red-600 font-bold" : "text-zinc-500"
                  }`}
                >
                  STOCK {p.stock}
                </div>
              </button>
            ))}
            {!filtered.length && (
              <div className="mono text-sm text-zinc-500 col-span-4">Nenhum produto encontrado.</div>
            )}
          </div>
        </section>

        <aside className="bg-white border-l border-zinc-300 flex flex-col min-h-0">
          <div className="p-4 border-b border-zinc-200 grid gap-2">
            <select
              data-testid="pos-customer-select"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Consumidor Final</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · dívida {kz(c.balance)} Kz
                </option>
              ))}
            </select>
            <select
              data-testid="pos-doctype-select"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              <option value="fatura_recibo">Fatura / Recibo</option>
              <option value="fatura_simplificada">Fatura Simplificada</option>
            </select>
          </div>

          <div className="flex-1 overflow-y-auto" data-testid="pos-cart">
            {cart.map((i) => (
              <div key={i.id} className="row-anim border-b border-zinc-100 px-4 py-2">
                <div className="flex justify-between gap-2">
                  <div className="text-sm font-semibold">{i.name}</div>
                  <button
                    data-testid={`cart-remove-${i.id}`}
                    onClick={() => setCart((p) => p.filter((x) => x.id !== i.id))}
                    className="text-red-600"
                  >
                    <Trash size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-1">
                    <button
                      data-testid={`cart-minus-${i.id}`}
                      onClick={() => changeQty(i.id, i.unit === "kg" ? -0.1 : -1)}
                      className="border border-zinc-300 p-1"
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      data-testid={`cart-qty-${i.id}`}
                      value={i.qty}
                      onChange={(e) => setQty(i.id, e.target.value)}
                      className="mono w-16 text-center border border-zinc-300 py-1 text-sm"
                    />
                    <button
                      data-testid={`cart-plus-${i.id}`}
                      onClick={() => changeQty(i.id, i.unit === "kg" ? 0.1 : 1)}
                      className="border border-zinc-300 p-1"
                    >
                      <Plus size={12} />
                    </button>
                    <span className="mono text-[10px] text-zinc-500 ml-1">
                      {i.unit} × {kz(i.sale_price)}
                    </span>
                  </div>
                  <div className="mono text-sm font-bold">{kz(i.qty * i.sale_price)} Kz</div>
                </div>
              </div>
            ))}
            {!cart.length && (
              <div className="p-6 mono text-xs text-zinc-400">
                Carrinho vazio. Leia um código de barras ou clique num produto.
              </div>
            )}
          </div>

          <div className="border-t-2 border-zinc-950 p-4">
            <div className="flex justify-between mono text-xs text-zinc-500">
              <span>Incidência</span>
              <span>{kz(total - ivaTotal)} Kz</span>
            </div>
            <div className="flex justify-between mono text-xs text-zinc-500">
              <span>IVA</span>
              <span data-testid="pos-iva-total">{kz(ivaTotal)} Kz</span>
            </div>
            <div className="flex justify-between items-end mt-2">
              <span className="text-sm font-bold uppercase">Total</span>
              <span data-testid="pos-total" className="mono text-3xl font-bold">
                {kz(total)} <span className="text-base">Kz</span>
              </span>
            </div>
            <button
              data-testid="pos-checkout-btn"
              onClick={() => openPayment(null)}
              className="mt-3 w-full bg-green-600 text-white py-5 text-lg font-bold hover:bg-green-700 transition-colors"
            >
              PAGAR [F9]
            </button>
          </div>
        </aside>
      </div>

      {payOpen && (
        <div className="no-print fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg border border-zinc-300" data-testid="payment-modal">
            <div className="px-5 py-4 border-b border-zinc-200 flex justify-between items-center">
              <h3 className="text-lg font-bold">Pagamento</h3>
              <span className="mono text-2xl font-bold">{kz(total)} Kz</span>
            </div>
            <div className="p-5 grid gap-3">
              {METHODS.map((m) => (
                <div key={m.key} className="flex items-center gap-3">
                  <label className="w-44 text-sm font-semibold">
                    {m.label} <span className="mono text-[10px] text-zinc-400">[{m.hot}]</span>
                  </label>
                  <input
                    data-testid={`payment-${m.key}-input`}
                    value={amounts[m.key] ?? ""}
                    onChange={(e) => setAmounts((a) => ({ ...a, [m.key]: e.target.value }))}
                    placeholder="0,00"
                    className="mono flex-1 border border-zinc-300 px-3 py-2 text-right text-base focus:border-zinc-950"
                  />
                  <button
                    data-testid={`payment-${m.key}-fill`}
                    onClick={() => setAmounts((a) => ({ ...a, [m.key]: missing.toFixed(2) }))}
                    className="mono text-[10px] border border-zinc-300 px-2 py-2 hover:bg-zinc-100"
                  >
                    RESTANTE
                  </button>
                </div>
              ))}
              <div className="border-t border-zinc-200 pt-3 mono text-sm grid gap-1">
                <div className="flex justify-between">
                  <span>Recebido</span>
                  <span data-testid="payment-received">{kz(paid)} Kz</span>
                </div>
                <div className="flex justify-between">
                  <span>Falta</span>
                  <span data-testid="payment-missing">{kz(missing)} Kz</span>
                </div>
                <div className="flex justify-between font-bold text-base">
                  <span>TROCO</span>
                  <span data-testid="payment-change">{kz(change)} Kz</span>
                </div>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-zinc-200 flex gap-2">
              <button
                data-testid="payment-cancel-btn"
                onClick={() => setPayOpen(false)}
                className="flex-1 border border-zinc-300 py-3 font-semibold hover:bg-zinc-100"
              >
                Cancelar [ESC]
              </button>
              <button
                data-testid="payment-confirm-btn"
                onClick={finalize}
                className="flex-1 bg-green-600 text-white py-3 font-bold hover:bg-green-700"
              >
                CONFIRMAR [F9]
              </button>
            </div>
          </div>
        </div>
      )}

      {cashModal && (
        <div className="no-print fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-sm border border-zinc-300 p-5" data-testid="cash-modal">
            <h3 className="text-lg font-bold">
              {cashModal === "open"
                ? "Abertura de caixa"
                : cashModal === "close"
                ? "Fecho de caixa"
                : "SAÍDA de caixa"}
            </h3>
            {cashModal === "close" && session && (
              <div className="mono text-xs text-zinc-500 mt-2">
                Esperado em caixa: {kz(session.expected_cash)} Kz
              </div>
            )}
            <input
              data-testid="cash-amount-input"
              value={cashValue}
              onChange={(e) => setCashValue(e.target.value)}
              placeholder="Valor em Kz"
              className="mono mt-4 w-full border border-zinc-300 px-3 py-3 text-right text-lg"
              autoFocus
            />
            {cashModal === "movement" && (
              <>
                <label className="block mt-4 text-[11px] font-semibold uppercase tracking-wide">
                  Motivo / Descrição (obrigatório)
                </label>
                <textarea
                  data-testid="cash-reason-input"
                  value={cashReason}
                  onChange={(e) => setCashReason(e.target.value)}
                  rows={2}
                  placeholder='Ex: "Pagamento de transporte", "Compra de material", "Depósito bancário"'
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 resize-none"
                />
              </>
            )}
            <div className="flex gap-2 mt-4">
              <button
                data-testid="cash-cancel-btn"
                onClick={() => setCashModal(null)}
                className="flex-1 border border-zinc-300 py-2"
              >
                Cancelar
              </button>
              <button
                data-testid="cash-confirm-btn"
                onClick={cashAction}
                className="flex-1 bg-zinc-950 text-white py-2 font-bold"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {lastSale && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white w-full max-w-sm border border-zinc-300 my-6" data-testid="sale-receipt-modal">
            <Receipt sale={lastSale} />
            <div className="no-print px-4 pt-3 flex items-center gap-2">
              <input
                id="autoprint-check"
                data-testid="autoprint-toggle"
                type="checkbox"
                checked={autoPrint}
                onChange={toggleAutoPrint}
                className="w-4 h-4 accent-zinc-950"
              />
              <label htmlFor="autoprint-check" className="text-xs text-zinc-600">
                Imprimir automaticamente na térmica após cada venda
              </label>
            </div>
            <div className="no-print grid grid-cols-2 gap-2 p-4 border-t border-zinc-200 mt-2">
              <button
                data-testid="receipt-thermal-btn"
                onClick={thermalPrint}
                className="border-2 border-zinc-950 py-2 font-semibold text-sm hover:bg-zinc-100"
                title="ESC/POS · 80mm · corte automático"
              >
                Imprimir 80mm
              </button>
              <button
                data-testid="receipt-close-btn"
                onClick={() => {
                  setLastSale(null);
                  searchRef.current?.focus();
                }}
                className="bg-zinc-950 text-white py-2 font-bold text-sm"
              >
                Nova venda
              </button>
              <button
                data-testid="receipt-print-btn"
                onClick={() => window.print()}
                className="col-span-2 border border-zinc-300 py-1.5 text-xs font-semibold hover:bg-zinc-50"
              >
                Imprimir via diálogo do sistema (A4)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}