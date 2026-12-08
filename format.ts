import type { OrderStatus } from "./db";

export const brl = (n: number) => (n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Aceita "1.250,50", "12,5" e "12.5". */
export const toNum = (v: string | number): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const s = v.trim();
  if (!s) return 0;
  const n = parseFloat(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? n : 0;
};

export const todayStr = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local
export const dateFromIso = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
export const isoFromDate = (d: string) => new Date(`${d}T12:00:00`).toISOString();

export const fmtDate = (s?: string | null) => {
  if (!s) return "";
  const d = s.length === 10 ? new Date(`${s}T00:00:00`) : new Date(s);
  return d.toLocaleDateString("pt-BR");
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pendente: "Pendente",
  andamento: "Em andamento",
  finalizado: "Finalizado",
  entregue: "Entregue",
};

export const statusClass = (s: OrderStatus) =>
  ({
    pendente: "bg-gold text-navy",
    andamento: "bg-sky-600 text-white",
    finalizado: "bg-green-600 text-white",
    entregue: "bg-slate-500 text-white",
  })[s];

export const PAYMENT_LABELS = {
  dinheiro: "Dinheiro",
  pix: "PIX",
  cartao_debito: "Cartão de débito",
  cartao_credito: "Cartão de crédito",
  faturado: "Faturado",
} as const;

export const ui = {
  input: "w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-base",
  label: "mb-1 block text-sm font-bold text-navy",
  btnNavy: "rounded-md bg-navy px-4 py-3 font-bold text-white disabled:opacity-60",
  btnGold: "rounded-md bg-gold px-4 py-3 font-bold text-navy disabled:opacity-60",
  btnOutline: "rounded-md border-2 border-navy px-4 py-3 font-bold text-navy disabled:opacity-60",
  btnDanger: "rounded-md border-2 border-red-600 px-4 py-3 font-bold text-red-600 disabled:opacity-60",
};
