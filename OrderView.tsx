import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MessageCircle, Pencil, Printer, Trash2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Header, Logo } from "../components/Header";
import { deleteOrder, getOrder, saveOrder, type OrderPayment, type ServiceOrder } from "../lib/db";
import { PAYMENT_LABELS, STATUS_LABELS, brl, fmtDate, ui } from "../lib/format";

function whatsappText(o: ServiceOrder): string {
  const L: string[] = ["*K-BEÇA Torneadora e Retífica*", ""];
  L.push(`Cliente: ${o.client}`, `Peça: ${o.part}${o.plate ? ` (${o.plate})` : ""}`);
  L.push(`Entrada: ${fmtDate(o.entry_date)}`, `Status: ${STATUS_LABELS[o.status]}`);
  if (o.services.length) L.push("", `Serviços: ${o.services.join(", ")}`);
  if (o.parts.length) L.push("", "Peças:", ...o.parts.map((p) => `- ${p.name}: ${brl(p.price)}`));
  if (o.extra_values.length) L.push("", "Valores:", ...o.extra_values.map((e) => `- ${e.name}: ${brl(e.value)}`));
  L.push("", `*Total: ${brl(o.total)}*`);
  L.push(o.paid_at ? `Pago em ${fmtDate(o.paid_at)}${o.payment_method ? ` (${PAYMENT_LABELS[o.payment_method]})` : ""}` : "Pagamento: a receber");
  return L.join("\n");
}

export default function OrderView() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<ServiceOrder | null | undefined>(undefined);
  const [method, setMethod] = useState<OrderPayment | "">("");

  useEffect(() => {
    getOrder(id).then((o) => setOrder(o ?? null));
  }, [id]);

  if (order === undefined) return <p className="p-6 text-slate-500">Carregando…</p>;
  if (order === null)
    return (
      <div className="min-h-screen">
        <Header back="/ordens" />
        <p className="p-6 text-red-600">Ordem não encontrada.</p>
      </div>
    );

  const o = order;
  const partsSubtotal = o.parts.reduce((a, p) => a + p.price, 0);
  const extrasSubtotal = o.extra_values.reduce((a, e) => a + e.value, 0);

  async function registerPayment() {
    const m = method || o.payment_method;
    if (!m) return;
    setOrder(await saveOrder({ ...o, payment_method: m, paid_at: new Date().toISOString() }));
  }

  async function remove() {
    if (!window.confirm("Excluir esta ordem definitivamente?")) return;
    await deleteOrder(o.id);
    navigate("/ordens", { replace: true });
  }

  async function shareWhatsApp() {
    const text = whatsappText(o);
    if (Capacitor.isNativePlatform()) {
      await Share.share({ text, dialogTitle: "Enviar ordem" });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    }
  }

  const th = "border-b border-slate-300 py-1 text-left text-xs font-bold uppercase text-slate-500";

  return (
    <div className="min-h-screen">
      <Header back="/ordens" />
      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4">
        {/* Ações */}
        <div className="no-print grid grid-cols-2 gap-2">
          <button onClick={() => window.print()} className={`${ui.btnNavy} flex items-center justify-center gap-2`}>
            <Printer className="h-4 w-4" /> Imprimir / PDF
          </button>
          <button onClick={shareWhatsApp} className="flex items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-3 font-bold text-white">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </button>
          <Link to={`/ordens/${o.id}/editar`} className={`${ui.btnGold} flex items-center justify-center gap-2`}>
            <Pencil className="h-4 w-4" /> Editar
          </Link>
          <button onClick={remove} className={`${ui.btnDanger} flex items-center justify-center gap-2`}>
            <Trash2 className="h-4 w-4" /> Excluir
          </button>
        </div>

        {!o.paid_at && (
          <div className="no-print flex gap-2 rounded-md border border-slate-300 bg-white p-3">
            <select className={ui.input} value={method || o.payment_method || ""} onChange={(e) => setMethod(e.target.value as OrderPayment)}>
              <option value="">Forma de pagamento…</option>
              {(Object.keys(PAYMENT_LABELS) as OrderPayment[]).map((k) => (
                <option key={k} value={k}>{PAYMENT_LABELS[k]}</option>
              ))}
            </select>
            <button onClick={registerPayment} disabled={!(method || o.payment_method)} className={ui.btnGold}>Pagar</button>
          </div>
        )}

        {/* FICHA (A4 / 720px) */}
        <article className="mx-auto w-full max-w-[720px] bg-white text-black shadow print:shadow-none">
          <div className="flex items-center gap-3 bg-navy px-5 py-4 text-white">
            <Logo size={48} />
            <div className="leading-tight">
              <div className="text-xl font-black">K-BEÇA Torneadora e Retífica</div>
              <div className="text-xs font-bold uppercase tracking-widest text-gold">Ordem de Serviço</div>
            </div>
          </div>
          <div className="h-1.5 bg-gold" />

          <div className="space-y-5 p-5">
            <section className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div><span className="font-bold text-navy">Cliente: </span>{o.client}</div>
              <div><span className="font-bold text-navy">Entrada: </span>{fmtDate(o.entry_date)}</div>
              <div><span className="font-bold text-navy">Peça: </span>{o.part}</div>
              <div><span className="font-bold text-navy">Placa: </span>{o.plate || "—"}</div>
              <div><span className="font-bold text-navy">Status: </span>{STATUS_LABELS[o.status]}</div>
            </section>

            {o.services.length > 0 && (
              <section>
                <h2 className="mb-1 font-black text-navy">Serviços solicitados</h2>
                <ul className="list-inside list-disc text-sm">{o.services.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
            )}

            {o.parts.length > 0 && (
              <section>
                <h2 className="mb-1 font-black text-navy">Peças compradas</h2>
                <table className="w-full text-sm">
                  <thead><tr><th className={th}>Peça</th><th className={`${th} text-right`}>Valor</th></tr></thead>
                  <tbody>{o.parts.map((p, i) => (
                    <tr key={i}><td className="py-1">{p.name}</td><td className="py-1 text-right">{brl(p.price)}</td></tr>
                  ))}</tbody>
                </table>
              </section>
            )}

            {o.extra_values.length > 0 && (
              <section>
                <h2 className="mb-1 font-black text-navy">Serviços / valores extras</h2>
                <table className="w-full text-sm">
                  <thead><tr><th className={th}>Descrição</th><th className={`${th} text-right`}>Valor</th></tr></thead>
                  <tbody>{o.extra_values.map((e, i) => (
                    <tr key={i}><td className="py-1">{e.name}</td><td className="py-1 text-right">{brl(e.value)}</td></tr>
                  ))}</tbody>
                </table>
              </section>
            )}

            {o.photos.length > 0 && (
              <section>
                <h2 className="mb-1 font-black text-navy">Fotos</h2>
                <div className="grid grid-cols-4 gap-2">
                  {o.photos.map((src, i) => <img key={i} src={src} alt="" className="h-24 w-full rounded object-cover" />)}
                </div>
              </section>
            )}

            {o.notes && (
              <section>
                <h2 className="mb-1 font-black text-navy">Observações</h2>
                <p className="whitespace-pre-wrap text-sm">{o.notes}</p>
              </section>
            )}

            <section className="space-y-1 rounded-md border border-slate-300 p-3 text-sm">
              <div className="flex justify-between"><span>Peças</span><span>{brl(partsSubtotal)}</span></div>
              <div className="flex justify-between"><span>Serviços / extras</span><span>{brl(extrasSubtotal)}</span></div>
              <div className="flex items-center justify-between rounded bg-navy px-3 py-2 text-white">
                <span className="font-black">TOTAL</span>
                <span className="text-xl font-black text-gold">{brl(o.total)}</span>
              </div>
              <div className={`pt-1 font-bold ${o.paid_at ? "text-green-700" : "text-red-600"}`}>
                {o.paid_at
                  ? `PAGO em ${fmtDate(o.paid_at)}${o.payment_method ? ` — ${PAYMENT_LABELS[o.payment_method]}` : ""}`
                  : `A RECEBER${o.payment_method ? ` — ${PAYMENT_LABELS[o.payment_method]}` : ""}`}
              </div>
            </section>

            <div className="pt-10 text-center text-sm">
              <div className="mx-auto w-3/4 border-t border-black pt-1">Assinatura do cliente</div>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
