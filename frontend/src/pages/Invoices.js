import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz } from "@/lib/api";
import { Receipt as ReceiptView } from "@/components/Receipt";
import { printThermal } from "@/lib/escpos";
import { useCompany } from "@/lib/company";
import { useAuth } from "@/context/AuthContext";
import { Eye, FileX } from "@phosphor-icons/react";

const LABEL = {
  fatura_recibo: "Fatura/Recibo",
  fatura_simplificada: "Fatura Simplificada",
  nota_credito: "Nota de Crédito",
};

export default function Invoices() {
  const { user } = useAuth();
  const company = useCompany();
  const [sales, setSales] = useState([]);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    const { data } = await api.get("/sales", { params: { limit: 200 } });
    setSales(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const creditNote = async (id) => {
    try {
      const { data } = await api.post(`/sales/${id}/credit-note`);
      setSelected(data);
      toast.success(`Nota de crédito ${data.doc_number} emitida`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold">Faturação (AGT)</h1>
      <p className="text-sm text-zinc-500 mt-1">
        Documentos emitidos com discriminação de IVA em Kwanza.
      </p>

      <div className="mt-6 bg-white border border-zinc-300 overflow-x-auto">
        <table className="w-full text-sm" data-testid="invoices-table">
          <thead className="bg-zinc-950 text-white text-left">
            <tr>
              <th className="px-3 py-2">Documento</th>
              <th className="px-3 py-2">Tipo</th>
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">Cliente</th>
              <th className="px-3 py-2 text-right">Incidência</th>
              <th className="px-3 py-2 text-right">IVA</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s, i) => (
              <tr key={s._id} data-testid={`invoice-row-${s._id}`} className={i % 2 ? "bg-zinc-50" : ""}>
                <td className="px-3 py-2 mono font-bold">{s.doc_number}</td>
                <td className="px-3 py-2 text-xs">{LABEL[s.doc_type]}</td>
                <td className="px-3 py-2 mono text-xs">
                  {new Date(s.created_at).toLocaleString("pt-PT")}
                </td>
                <td className="px-3 py-2">{s.customer_name}</td>
                <td className="px-3 py-2 mono text-right">{kz(s.subtotal)}</td>
                <td className="px-3 py-2 mono text-right">{kz(s.iva_total)}</td>
                <td className="px-3 py-2 mono text-right font-bold">{kz(s.total)}</td>
                <td className="px-3 py-2">
                  <span
                    className={`mono text-[10px] px-2 py-0.5 ${
                      s.status === "anulada" ? "bg-red-600 text-white" : "bg-zinc-200"
                    }`}
                  >
                    {s.status.toUpperCase()}
                  </span>
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button
                    data-testid={`view-invoice-${s._id}`}
                    onClick={() => setSelected(s)}
                    className="text-zinc-600 hover:text-zinc-950 mr-3"
                  >
                    <Eye size={18} />
                  </button>
                  {user?.role === "admin" && s.status === "emitida" && s.doc_type !== "nota_credito" && (
                    <button
                      data-testid={`credit-note-${s._id}`}
                      onClick={() => creditNote(s._id)}
                      className="text-red-600 hover:text-red-800"
                      title="Emitir nota de crédito"
                    >
                      <FileX size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!sales.length && (
              <tr>
                <td colSpan={9} className="px-3 py-6 mono text-xs text-zinc-400">
                  Nenhum documento emitido.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white w-full max-w-sm border border-zinc-300 my-6" data-testid="invoice-modal">
            <ReceiptView sale={selected} />
            <div className="no-print flex gap-2 p-4 border-t border-zinc-200">
              <button
                data-testid="invoice-thermal-btn"
                onClick={async () => {
                  const r = await printThermal(selected, company);
                  if (r.ok) toast.success("Enviado para a impressora térmica");
                  else if (r.mode === "download")
                    toast.info("Sem acesso USB — ficheiro .bin descarregado");
                  else toast.error("Nenhuma impressora térmica conectada");
                }}
                className="flex-1 border-2 border-zinc-950 py-2 font-semibold text-sm"
              >
                Imprimir 80mm
              </button>
              <button onClick={() => window.print()} className="flex-1 border border-zinc-300 py-2">
                A4
              </button>
              <button
                data-testid="invoice-close-btn"
                onClick={() => setSelected(null)}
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