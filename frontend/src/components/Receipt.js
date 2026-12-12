import { kzFull } from "@/lib/api";
import { useCompany } from "@/lib/company";

const LABELS = {
  fatura_recibo: "FATURA / RECIBO",
  fatura_simplificada: "FATURA SIMPLIFICADA",
  nota_credito: "NOTA DE CRÉDITO",
};

const METHODS = { dinheiro: "Dinheiro", tpa: "TPA", express: "Multicaixa Express", fiado: "Fiado" };

export const Receipt = ({ sale }) => {
  const company = useCompany();
  if (!sale) return null;
  return (
    <div className="bg-white p-5 mono text-[12px] leading-relaxed" data-testid="receipt-view">
      <div className="text-center">
        {company.logo && (
          <img src={company.logo} alt="" className="h-12 mx-auto mb-1 object-contain" />
        )}
        <div className="font-bold text-sm">{company.company_name}</div>
        {company.address && <div>{company.address}</div>}
        {(company.nif || company.phone) && (
          <div>
            {company.nif && <span>NIF: {company.nif}</span>}
            {company.nif && company.phone && <span> · </span>}
            {company.phone && <span>Tel: {company.phone}</span>}
          </div>
        )}
      </div>
      <div className="border-t border-dashed border-zinc-400 my-3" />
      <div className="flex justify-between font-bold">
        <span>{LABELS[sale.doc_type]}</span>
        <span data-testid="receipt-doc-number">{sale.doc_number}</span>
      </div>
      <div>Data: {new Date(sale.created_at).toLocaleString("pt-PT")}</div>
      <div>Operador: {sale.user_email}</div>
      <div>Cliente: {sale.customer_name}</div>
      {sale.customer_nif && <div>NIF/BI: {sale.customer_nif}</div>}
      {sale.ref_doc && <div>Ref. documento: {sale.ref_doc}</div>}
      <div className="border-t border-dashed border-zinc-400 my-3" />
      {sale.items.map((it, i) => (
        <div key={i} className="mb-1">
          <div>{it.name}</div>
          <div className="flex justify-between">
            <span>
              {it.qty} {it.unit} x {kzFull(it.unit_price)} (IVA {it.iva_rate}%)
            </span>
            <span>{kzFull(it.total)}</span>
          </div>
        </div>
      ))}
      <div className="border-t border-dashed border-zinc-400 my-3" />
      <div className="flex justify-between">
        <span>Incidência (s/IVA)</span>
        <span>{kzFull(sale.subtotal)}</span>
      </div>
      {(sale.iva_summary || []).map((s, i) => (
        <div key={i} className="flex justify-between">
          <span>IVA {s.rate}% sobre {kzFull(s.base)}</span>
          <span>{kzFull(s.iva)}</span>
        </div>
      ))}
      {sale.discount > 0 && (
        <div className="flex justify-between">
          <span>Desconto</span>
          <span>-{kzFull(sale.discount)}</span>
        </div>
      )}
      <div className="flex justify-between font-bold text-sm mt-2">
        <span>TOTAL</span>
        <span data-testid="receipt-total">{kzFull(sale.total)}</span>
      </div>
      <div className="border-t border-dashed border-zinc-400 my-3" />
      {(sale.payments || []).map((p, i) => (
        <div key={i} className="flex justify-between">
          <span>{METHODS[p.method] || p.method}</span>
          <span>{kzFull(p.amount)}</span>
        </div>
      ))}
      {sale.change > 0 && (
        <div className="flex justify-between font-bold">
          <span>TROCO</span>
          <span data-testid="receipt-change">{kzFull(sale.change)}</span>
        </div>
      )}
      {sale.credit_amount > 0 && (
        <div className="flex justify-between font-bold">
          <span>A CRÉDITO (FIADO)</span>
          <span>{kzFull(sale.credit_amount)}</span>
        </div>
      )}
      <div className="border-t border-dashed border-zinc-400 my-3" />
      <div className="text-center text-[10px]">
        {company.footer}
        <br />
        {company.thank_you}
      </div>
    </div>
  );
};