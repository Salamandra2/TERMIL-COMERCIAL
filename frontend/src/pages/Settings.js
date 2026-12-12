import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { COMPANY_DEFAULTS, fetchCompany } from "@/lib/company";
import { Gear, Image as ImageIcon, Trash } from "@phosphor-icons/react";

const MAX_LOGO_BYTES = 500 * 1024; // ~500KB

export default function Settings() {
  const [form, setForm] = useState({ ...COMPANY_DEFAULTS });
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    fetchCompany().then((c) => {
      setForm({ ...COMPANY_DEFAULTS, ...c });
      setLoaded(true);
    });
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Escolha um ficheiro de imagem");
    if (file.size > MAX_LOGO_BYTES) return toast.error("Imagem demasiado grande (máximo ~500KB)");
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, logo: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!form.company_name.trim()) return toast.error("O nome da empresa é obrigatório");
    try {
      const { data } = await api.put("/settings/company", form);
      toast.success("Configuração guardada — os recibos já usam os novos dados");
      setForm({ ...form, ...data });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const field = (label, key, testid, textarea = false) => (
    <div className={textarea ? "md:col-span-2" : ""}>
      <label className="text-[11px] font-semibold uppercase tracking-wide">{label}</label>
      {textarea ? (
        <textarea
          data-testid={testid}
          value={form[key] ?? ""}
          onChange={set(key)}
          rows={2}
          className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 resize-none"
        />
      ) : (
        <input
          data-testid={testid}
          value={form[key] ?? ""}
          onChange={set(key)}
          className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
        />
      )}
    </div>
  );

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold flex items-center gap-3">
        <Gear size={28} weight="bold" /> Configuração da Fatura
      </h1>
      <p className="text-sm text-zinc-500 mt-1">
        Personalize o cabeçalho e rodapé dos documentos fiscais impressos
        (fatura/recibo, nota de crédito e via térmica 80mm).
      </p>

      <div className="mt-6 grid lg:grid-cols-3 gap-6 items-start">
        <form
          data-testid="settings-form"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="lg:col-span-2 bg-white border border-zinc-300 p-5"
        >
          {!loaded && <div className="mono text-xs text-zinc-400">A carregar...</div>}
          <div className="grid md:grid-cols-2 gap-4">
            {field("Nome da empresa", "company_name", "settings-company-input")}
            {field("NIF / Contribuinte", "nif", "settings-nif-input")}
            {field("Endereço", "address", "settings-address-input")}
            {field("Telefone", "phone", "settings-phone-input")}
            {field("Texto de agradecimento", "thank_you", "settings-thanks-input")}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wide">
                Logotipo (opcional)
              </label>
              <input
                ref={fileRef}
                data-testid="settings-logo-input"
                type="file"
                accept="image/*"
                onChange={pickLogo}
                className="mt-1 w-full text-sm file:mr-3 file:border file:border-zinc-300 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold"
              />
            </div>
            {field("Rodapé personalizado", "footer", "settings-footer-input", true)}
          </div>
          {form.logo && (
            <button
              type="button"
              data-testid="settings-logo-remove"
              onClick={() => setForm((f) => ({ ...f, logo: null }))}
              className="mt-3 inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800"
            >
              <Trash size={12} /> Remover logotipo
            </button>
          )}
          <button
            data-testid="settings-save-btn"
            type="submit"
            className="mt-6 w-full bg-zinc-950 text-white py-3 font-bold hover:bg-zinc-800"
          >
            GUARDAR CONFIGURAÇÃO
          </button>
        </form>

        <aside className="bg-white border border-zinc-300 p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            <ImageIcon size={14} /> Pré-visualização do cabeçalho
          </div>
          <div className="mono mt-3 border border-dashed border-zinc-300 p-4 text-center text-[12px] leading-relaxed bg-zinc-50">
            {form.logo && (
              <img src={form.logo} alt="" className="h-12 mx-auto mb-1 object-contain" />
            )}
            <div className="font-bold">{form.company_name || "—"}</div>
            {form.address && <div>{form.address}</div>}
            {(form.nif || form.phone) && (
              <div>
                {form.nif && <span>NIF: {form.nif}</span>}
                {form.nif && form.phone && <span> · </span>}
                {form.phone && <span>Tel: {form.phone}</span>}
              </div>
            )}
            <div className="border-t border-dashed border-zinc-400 my-2" />
            <div className="text-[10px]">{form.footer}</div>
            <div className="text-[10px] mt-1">{form.thank_you}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
