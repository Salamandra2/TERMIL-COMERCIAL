import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, errMsg, kz } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { DownloadSimple, FileCsv, FilePdf, MagnifyingGlass } from "@phosphor-icons/react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";

const METHODS = {
  dinheiro: "Dinheiro",
  tpa: "TPA",
  express: "Multicaixa Express",
  fiado: "Fiado",
};

const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const todayISO = () => new Date().toISOString().slice(0, 10);

export default function Reports() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [start, setStart] = useState(null); // null até saber a data da 1ª venda
  const [end, setEnd] = useState(todayISO());
  const [sales, setSales] = useState(null);
  const [loading, setLoading] = useState(false);
  const [operators, setOperators] = useState([]);
  const [opId, setOpId] = useState("");

  // A data começa a contar desde o primeiro dia de venda.
  useEffect(() => {
    api
      .get("/reports/first-sale")
      .then(({ data }) => setStart(data?.first_date || monthStart()))
      .catch(() => setStart(monthStart()));
  }, []);

  // Lista de funcionários para o filtro (apenas admin).
  useEffect(() => {
    if (!isAdmin) return;
    api
      .get("/users")
      .then(({ data }) => setOperators(data))
      .catch(() => {});
  }, [isAdmin]);

  const load = useCallback(async () => {
    if (!start) return;
    setLoading(true);
    try {
      const { data } = await api.get("/reports/sales-export", {
        params: {
          start,
          end,
          ...(isAdmin && opId ? { operator_id: opId } : {}),
        },
      });
      setSales(data.sales);
      if (!data.count)
        toast.info(
          isAdmin && opId
            ? "Sem vendas deste funcionário no período selecionado"
            : "Sem vendas no período selecionado"
        );
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [start, end, isAdmin, opId]);

  useEffect(() => {
    load();
  }, [load]);

  const agg = useMemo(() => {
    const rows = sales || [];
    const byOperator = {};
    const byProduct = {};
    const byMethod = {};
    const iva = {};
    let total = 0;
    let totalBase = 0;
    let totalIva = 0;
    let discount = 0;
    for (const s of rows) {
      total += s.total || 0;
      totalBase += s.subtotal || 0;
      totalIva += s.iva_total || 0;
      discount += s.discount || 0;
      const op = byOperator[s.user_email || "-"] || {
        operador: s.user_email || "-",
        docs: 0,
        total: 0,
        dinheiro: 0,
        tpa: 0,
        express: 0,
        fiado: 0,
      };
      op.docs += 1;
      op.total = +(op.total + (s.total || 0)).toFixed(2);
      for (const p of s.payments || []) {
        if (op[p.method] !== undefined) op[p.method] = +(op[p.method] + p.amount).toFixed(2);
        const m = (byMethod[p.method] = byMethod[p.method] || { metodo: METHODS[p.method] || p.method, valor: 0 });
        m.valor = +(m.valor + p.amount).toFixed(2);
      }
      byOperator[s.user_email || "-"] = op;
      for (const it of s.items || []) {
        const pr = (byProduct[it.name] = byProduct[it.name] || {
          produto: it.name,
          qtd: 0,
          total: 0,
          incidencia: 0,
          iva: 0,
        });
        pr.qtd = +(pr.qtd + it.qty).toFixed(3);
        pr.total = +(pr.total + it.total).toFixed(2);
        pr.incidencia = +(pr.incidencia + it.base).toFixed(2);
        pr.iva = +(pr.iva + it.iva).toFixed(2);
      }
      for (const iv of s.iva_summary || []) {
        const key = String(iv.rate);
        const r = (iva[key] =
          iva[key] || { taxa: Number(key), base: 0, iva: 0, total: 0 });
        r.base = +(r.base + iv.base).toFixed(2);
        r.iva = +(r.iva + iv.iva).toFixed(2);
        r.total = +(r.total + iv.base + iv.iva).toFixed(2);
      }
    }
    return {
      operators: Object.values(byOperator).sort((a, b) => b.total - a.total),
      products: Object.values(byProduct).sort((a, b) => b.total - a.total),
      methods: Object.values(byMethod).sort((a, b) => b.valor - a.valor),
      ivaRows: Object.values(iva).sort((a, b) => b.taxa - a.taxa),
      total: +total.toFixed(2),
      totalBase: +totalBase.toFixed(2),
      totalIva: +totalIva.toFixed(2),
      discount: +discount.toFixed(2),
      count: rows.length,
    };
  }, [sales]);

  const exportExcel = () => {
    if (!sales?.length) return toast.error("Carregue um período com vendas");
    const vendas = sales.map((s) => ({
      Documento: s.doc_number,
      Tipo: s.doc_type,
      Data: new Date(s.created_at).toLocaleString("pt-PT"),
      Operador: s.user_email,
      Cliente: s.customer_name,
      NIF: s.customer_nif || "",
      Incidencia: s.subtotal,
      IVA: s.iva_total,
      Desconto: s.discount,
      Total: s.total,
      Estado: s.status,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(vendas), "Vendas");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(agg.products),
      "Por Produto"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(agg.operators),
      "Por Operador"
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(agg.methods), "Por Metodo");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        agg.ivaRows.map((r) => ({
          Taxa: `${r.taxa}%`,
          Incidencia: r.base,
          IVA: r.iva,
          Total: r.total,
        }))
      ),
      "Resumo IVA"
    );
    XLSX.writeFile(wb, `termil_vendas_${start}_${end}.xlsx`);
    toast.success("Excel exportado");
  };

  const exportCSV = () => {
    if (!sales?.length) return toast.error("Carregue um período com vendas");
    const head = [
      "Documento",
      "Tipo",
      "Data",
      "Operador",
      "Cliente",
      "Incidencia",
      "IVA",
      "Desconto",
      "Total",
    ];
    const lines = [head.join(";")];
    for (const s of sales) {
      lines.push(
        [
          s.doc_number,
          s.doc_type,
          new Date(s.created_at).toLocaleString("pt-PT"),
          s.user_email,
          `"${s.customer_name}"`,
          s.subtotal,
          s.iva_total,
          s.discount,
          s.total,
        ].join(";")
      );
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `termil_vendas_${start}_${end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado");
  };

  const exportIvaPdf = () => {
    if (!sales?.length) return toast.error("Carregue um período com vendas");
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = 210;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("TERMIL COMERCIAL, LDA", W / 2, 20, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Rua Direita do Cazenga, Luanda · NIF: 5417098765", W / 2, 26, {
      align: "center",
    });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("MAPA RESUMO DE IVA (AGT)", W / 2, 36, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Periodo: ${start} a ${end}`, W / 2, 42, { align: "center" });

    let y = 54;
    doc.setFont("helvetica", "bold");
    doc.text("Taxa", 30, y, { align: "center" });
    doc.text("Incidencia (AOA)", 85, y, { align: "right" });
    doc.text("IVA liquidado (AOA)", 130, y, { align: "right" });
    doc.text("Total c/IVA (AOA)", 180, y, { align: "right" });
    doc.line(25, y + 2, 185, y + 2);
    doc.setFont("helvetica", "normal");
    y += 9;
    for (const r of agg.ivaRows) {
      doc.text(`${r.taxa}%`, 30, y, { align: "center" });
      doc.text(kz(r.base), 85, y, { align: "right" });
      doc.text(kz(r.iva), 130, y, { align: "right" });
      doc.text(kz(r.base + r.iva), 180, y, { align: "right" });
      y += 8;
    }
    doc.line(25, y, 185, y);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL", 30, y);
    doc.text(kz(agg.totalBase), 85, y, { align: "right" });
    doc.text(kz(agg.totalIva), 130, y, { align: "right" });
    doc.text(kz(agg.totalBase + agg.totalIva), 180, y, { align: "right" });

    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Documentos emitidos: ${agg.count}`, 25, y);
    y += 6;
    doc.text(`Total facturado (c/IVA): ${kz(agg.total)} AOA`, 25, y);
    y += 6;
    if (agg.discount > 0) {
      doc.text(`Descontos concedidos: ${kz(agg.discount)} AOA`, 25, y);
      y += 6;
    }
    y += 12;
    doc.line(130, y, 180, y);
    y += 5;
    doc.text("O Responsavel", 155, y, { align: "center" });
    y += 12;
    doc.setFontSize(8);
    doc.text(
      `Emitido em ${new Date().toLocaleString("pt-PT")} por ${user?.email || "-"}`,
      W / 2,
      y,
      { align: "center" }
    );
    doc.save(`termil_iva_${start}_${end}.pdf`);
    toast.success("PDF de IVA exportado");
  };

  const kpi = (label, value, testid) => (
    <div className="bg-white border border-zinc-300 p-4" data-testid={testid}>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className="mono text-xl font-bold mt-1">{value}</div>
    </div>
  );

  const simpleTable = (head, rows, testid) => (
    <table className="w-full text-sm" data-testid={testid}>
      <thead className="bg-zinc-950 text-white text-left">
        <tr>{head.map((h, i) => <th key={i} className={`px-3 py-2 ${i ? "text-right" : ""}`}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={i % 2 ? "bg-zinc-50" : ""}>
            {r.map((c, j) => (
              <td key={j} className={`px-3 py-1.5 ${j ? "mono text-right" : "font-semibold"}`}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold">
        {isAdmin ? "Relatórios & Exportação" : "O Meu Relatório de Vendas"}
      </h1>
      <p className="text-sm text-zinc-500 mt-1">
        {isAdmin
          ? "Exportações para AGT e gestão interna. Dados de vendas emitidas no período."
          : "Todas as vendas feitas na sua conta, no período selecionado."}
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-3 bg-white border border-zinc-300 p-4">
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wide">De</label>
          <input
            data-testid="report-start-input"
            type="date"
            value={start || ""}
            onChange={(e) => setStart(e.target.value)}
            className="ml-0 mt-1 block border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wide">Até</label>
          <input
            data-testid="report-end-input"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="mt-1 block border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
          />
        </div>
        {isAdmin && (
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide">Funcionário</label>
            <select
              data-testid="report-operator-select"
              value={opId}
              onChange={(e) => setOpId(e.target.value)}
              className="mt-1 block border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 min-w-[220px]"
            >
              <option value="">Todos os funcionários</option>
              {operators.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name || o.email} · {o.email}
                </option>
              ))}
            </select>
          </div>
        )}
        <button
          data-testid="report-load-btn"
          onClick={load}
          disabled={loading}
          className="bg-zinc-950 text-white px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-800 disabled:opacity-50"
        >
          <MagnifyingGlass size={16} weight="bold" /> {loading ? "A carregar..." : "CARREGAR"}
        </button>
        <div className="ml-auto flex gap-2">
          <button
            data-testid="export-excel-btn"
            onClick={exportExcel}
            className="border border-zinc-950 px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-100"
          >
            <DownloadSimple size={16} weight="bold" /> Excel
          </button>
          <button
            data-testid="export-csv-btn"
            onClick={exportCSV}
            className="border border-zinc-950 px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-100"
          >
            <FileCsv size={16} weight="bold" /> CSV
          </button>
          {isAdmin && (
            <button
              data-testid="export-pdf-btn"
              onClick={exportIvaPdf}
              className="bg-red-600 text-white px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-red-700"
            >
              <FilePdf size={16} weight="bold" /> PDF IVA (AGT)
            </button>
          )}
        </div>
      </div>

      {sales && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {kpi("Documentos", String(agg.count), "rep-count")}
            {kpi("Total facturado", `${kz(agg.total)} Kz`, "rep-total")}
            {kpi("Incidência (s/IVA)", `${kz(agg.totalBase)} Kz`, "rep-base")}
            {kpi("IVA liquidado", `${kz(agg.totalIva)} Kz`, "rep-iva")}
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mt-6">
            <div className="bg-white border border-zinc-300 overflow-x-auto">
              <h2 className="font-bold px-3 pt-3">Resumo IVA por taxa</h2>
              <div className="mt-2">
                {simpleTable(
                  ["Taxa", "Incidência", "IVA", "Total"],
                  agg.ivaRows.map((r) => [
                    `${r.taxa}%`,
                    kz(r.base),
                    kz(r.iva),
                    kz(r.base + r.iva),
                  ]),
                  "rep-iva-table"
                )}
              </div>
            </div>
            <div className="bg-white border border-zinc-300 overflow-x-auto">
              <h2 className="font-bold px-3 pt-3">Vendas por método de pagamento</h2>
              <div className="mt-2">
                {simpleTable(
                  ["Método", "Valor"],
                  agg.methods.map((m) => [m.metodo, kz(m.valor)]),
                  "rep-methods-table"
                )}
              </div>
            </div>
            <div className="bg-white border border-zinc-300 overflow-x-auto">
              <h2 className="font-bold px-3 pt-3">Vendas por operador</h2>
              <div className="mt-2">
                {simpleTable(
                  ["Operador", "Docs", "Total"],
                  agg.operators.map((o) => [o.operador, String(o.docs), kz(o.total)]),
                  "rep-operators-table"
                )}
              </div>
            </div>
            <div className="bg-white border border-zinc-300 overflow-x-auto max-h-80 overflow-y-auto">
              <h2 className="font-bold px-3 pt-3 sticky top-0 bg-white">Produtos vendidos</h2>
              <div className="mt-2">
                {simpleTable(
                  ["Produto", "Qtd", "Total"],
                  agg.products.slice(0, 100).map((p) => [p.produto, String(p.qtd), kz(p.total)]),
                  "rep-products-table"
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
