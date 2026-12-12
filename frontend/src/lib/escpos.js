// Codificador ESC/POS para impressoras térmicas de 80mm (48 colunas).
// Sem dependências externas. Suporta negrito, centrado, tamanho duplo e corte.

const WIDTH = 48;

const ESC = 0x1b;
const GS = 0x1d;

const ACCENTS = {
  á: "a", à: "a", â: "a", ã: "a", ä: "a",
  é: "e", è: "e", ê: "e", ë: "e",
  í: "i", ì: "i", î: "i", ï: "i",
  ó: "o", ò: "o", ô: "o", õ: "o", ö: "o",
  ú: "u", ù: "u", û: "u", ü: "u",
  ç: "c", ñ: "n", Á: "A", À: "A", Â: "A", Ã: "A", Ä: "A",
  É: "E", È: "E", Ê: "E", Ë: "E",
  Í: "I", Ì: "I", Î: "I", Ï: "I",
  Ó: "O", Ò: "O", Ô: "O", Õ: "O", Ö: "O",
  Ú: "U", Ù: "U", Û: "U", Ü: "U",
  Ç: "C", Ñ: "N", º: "o", ª: "a", "·": "-",
};

const ascii = (s) =>
  String(s ?? "")
    .replace(/[^\u0000-\u007f]/g, (c) => ACCENTS[c] || "?")
    .replace(/\t/g, " ");

const kzFmt = (v) =>
  new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(v || 0)
  );

class EscPosBuilder {
  constructor() {
    this.bytes = [];
  }
  raw(...b) {
    this.bytes.push(...b);
    return this;
  }
  text(s = "") {
    for (const ch of ascii(s)) this.bytes.push(ch.charCodeAt(0) & 0xff);
    this.bytes.push(0x0a);
    return this;
  }
  init() {
    return this.raw(ESC, 0x40);
  }
  align(mode = "left") {
    return this.raw(ESC, 0x61, { left: 0, center: 1, right: 2 }[mode] ?? 0);
  }
  bold(on = true) {
    return this.raw(ESC, 0x45, on ? 1 : 0);
  }
  size(double = false) {
    return this.raw(GS, 0x21, double ? 0x11 : 0x00);
  }
  divider(char = "-", width = WIDTH) {
    return this.text(char.repeat(width));
  }
  row(left, right) {
    const l = ascii(left).slice(0, WIDTH - 1);
    const r = ascii(right);
    const pad = Math.max(WIDTH - l.length - r.length, 1);
    return this.text(l + " ".repeat(pad) + r);
  }
  wrap(text, width = WIDTH) {
    const words = ascii(text).split(/\s+/);
    let line = "";
    const out = [];
    for (const w of words) {
      if ((line + (line ? " " : "") + w).length > width) {
        if (line) out.push(line);
        line = w.slice(0, width);
      } else {
        line += (line ? " " : "") + w;
      }
    }
    if (line) out.push(line);
    out.forEach((l) => this.text(l));
    return this;
  }
  feed(n = 1) {
    return this.raw(ESC, 0x64, n);
  }
  cut() {
    // Corte parcial automatico: GS V 66 0
    return this.raw(GS, 0x56, 0x42, 0x00);
  }
  build() {
    return new Uint8Array(this.bytes);
  }
}

const LABELS = {
  fatura_recibo: "FATURA / RECIBO",
  fatura_simplificada: "FATURA SIMPLIFICADA",
  nota_credito: "NOTA DE CREDITO",
};

const METHODS = {
  dinheiro: "Dinheiro",
  tpa: "TPA",
  express: "Multicaixa Express",
  fiado: "Fiado",
};

export function buildEscPos(sale, opts = {}) {
  if (!sale) throw new Error("Sem dados de venda");
  const b = new EscPosBuilder();
  b.init();

  // Cabecalho
  b.align("center").bold(true).size(true);
  b.wrap((opts.company || "TERMIL COMERCIAL, LDA").toUpperCase());
  b.size(false).bold(false);
  b.wrap(opts.address || "Rua Direita do Cazenga, Luanda");
  b.wrap(`NIF: ${opts.nif || "5417098765"} Tel: ${opts.phone || "+244 923 000 000"}`);

  b.align("left");
  b.divider("=");
  b.bold(true);
  b.row(LABELS[sale.doc_type] || sale.doc_type, sale.doc_number || "");
  b.bold(false);
  b.text(`Data: ${new Date(sale.created_at).toLocaleString("pt-PT")}`);
  b.text(`Operador: ${sale.user_email || "-"}`);
  b.text(`Cliente: ${sale.customer_name || "Consumidor Final"}`);
  if (sale.customer_nif) b.text(`NIF/BI: ${sale.customer_nif}`);
  if (sale.ref_doc) b.text(`Ref. documento: ${sale.ref_doc}`);
  b.divider("-");

  // Itens
  for (const it of sale.items || []) {
    b.wrap(it.name);
    b.row(
      `  ${it.qty} ${it.unit} x ${kzFmt(it.unit_price)} (IVA ${it.iva_rate}%)`,
      `${kzFmt(it.total)}`
    );
  }
  b.divider("-");

  b.row("Incidencia (s/IVA)", kzFmt(sale.subtotal));
  for (const s of sale.iva_summary || []) {
    b.row(`IVA ${s.rate}% sobre ${kzFmt(s.base)}`, kzFmt(s.iva));
  }
  if (sale.discount > 0) b.row("Desconto", `-${kzFmt(sale.discount)}`);
  b.feed(0);
  b.align("right").bold(true).size(true);
  b.row("TOTAL", `${kzFmt(sale.total)}`).align("left").size(false).bold(false);
  for (const p of sale.payments || []) {
    b.row(METHODS[p.method] || p.method, kzFmt(p.amount));
  }
  if (sale.change > 0) b.bold(true).row("TROCO", kzFmt(sale.change)).bold(false);
  if (sale.credit_amount > 0)
    b.bold(true).row("A CREDITO (FIADO)", kzFmt(sale.credit_amount)).bold(false);

  b.divider("-");
  b.align("center");
  b.wrap(
    opts.footer || "Documento processado por programa validado — Regime Geral de IVA (14%)"
  );
  if (opts.thank_you) b.wrap(opts.thank_you);
  else b.wrap("Obrigado pela sua preferencia!");
  b.feed(4);
  b.cut();
  return b.build();
}

/** Envia bytes via WebUSB (Chrome/Edge). Devolve true em caso de sucesso. */
async function sendViaWebUSB(bytes) {
  if (!navigator.usb) return false;
  const device = await navigator.usb.requestDevice({ filters: [] });
  await device.open();
  try {
    if (device.configuration === null) await device.selectConfiguration(1);
    let iface = null;
    let endpoint = null;
    for (const c of device.configuration.interfaces) {
      for (const alt of c.alternates) {
        const ep = alt.endpoints.find(
          (e) => e.direction === "out" && e.type === "bulk"
        );
        if (ep) {
          iface = c.interfaceNumber;
          endpoint = ep.endpointNumber;
          break;
        }
      }
      if (endpoint !== null) break;
    }
    if (iface === null) return false;
    await device.claimInterface(iface);
    const CHUNK = 512;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      await device.transferOut(endpoint, bytes.subarray(i, i + CHUNK));
    }
    return true;
  } finally {
    await device.close().catch(() => {});
  }
}

/** Descarrega .bin para envio manual (COPY /B recibo.bin \\PC\IMPRIMIDORA). */
function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Imprime recibo termico 80mm.
 * Tenta ligacao direta via WebUSB; se nao conseguir, descarrega ficheiro .bin.
 */
export async function printThermal(sale, opts = {}) {
  const bytes = buildEscPos(sale, opts);
  try {
    if (await sendViaWebUSB(bytes)) return { ok: true, mode: "usb" };
    return { ok: false, mode: "none" };
  } catch (e) {
    downloadBytes(
      bytes,
      `recibo_${(sale.doc_number || "POS").replace(/[/\s]/g, "-")}.bin`
    );
    return { ok: false, mode: "download", error: e };
  }
}

export const AUTO_PRINT_KEY = "pos_autoprint";
export const getAutoPrint = () => localStorage.getItem(AUTO_PRINT_KEY) === "1";
export const setAutoPrint = (v) =>
  localStorage.setItem(AUTO_PRINT_KEY, v ? "1" : "0");
