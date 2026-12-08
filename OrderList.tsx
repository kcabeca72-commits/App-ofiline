import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Header } from "../components/Header";
import { listOrders, type OrderStatus, type ServiceOrder } from "../lib/db";
import { STATUS_LABELS, brl, fmtDate, statusClass, ui } from "../lib/format";

type Tab = "abertas" | "pagas";
const FILTERS: { key: Exclude<OrderStatus, "entregue">; label: string }[] = [
  { key: "pendente", label: "Pendentes" },
  { key: "andamento", label: "Em Andamento" },
  { key: "finalizado", label: "Finalizados" },
];

// "Pagas/Entregues" = já paga OU já entregue. O resto é "Aberta".
const isClosed = (o: ServiceOrder) => o.paid_at !== null || o.status === "entregue";

export default function OrderList() {
  const [orders, setOrders] = useState<ServiceOrder[] | null>(null);
  const [tab, setTab] = useState<Tab>("abertas");
  const [filter, setFilter] = useState<OrderStatus | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    listOrders().then(setOrders);
  }, []);

  const tabList = useMemo(
    () => (orders ?? []).filter((o) => (tab === "pagas" ? isClosed(o) : !isClosed(o))),
    [orders, tab],
  );
  const counts = useMemo(() => {
    const c: Record<string, number> = { pendente: 0, andamento: 0, finalizado: 0 };
    tabList.forEach((o) => { if (o.status in c) c[o.status]++; });
    return c;
  }, [tabList]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return tabList.filter((o) => {
      if (filter && o.status !== filter) return false;
      return !t || o.client.toLowerCase().includes(t) || o.part.toLowerCase().includes(t);
    });
  }, [tabList, filter, q]);

  const tabBtn = (on: boolean) =>
    `flex-1 rounded-md px-3 py-2 font-bold ${on ? "bg-navy text-white" : "border border-navy text-navy"}`;

  return (
    <div className="min-h-screen">
      <Header back="/" />
      <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-black text-navy">ORDENS DE SERVIÇO</h1>

        <Link to="/ordens/nova" className={`${ui.btnGold} flex w-full items-center justify-center gap-2 py-4 text-lg`}>
          <Plus className="h-6 w-6" /> Nova Ordem de Serviço
        </Link>

        <div className="grid grid-cols-3 gap-2">
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(on ? null : f.key)}
                className={`rounded-lg p-3 text-center shadow-sm ${on ? "bg-navy text-white ring-2 ring-gold" : "bg-white text-navy"}`}
              >
                <div className="text-3xl font-black">{counts[f.key]}</div>
                <div className="text-xs font-bold">{f.label}</div>
              </button>
            );
          })}
        </div>

        <input className={ui.input} placeholder="Buscar por cliente ou peça" value={q} onChange={(e) => setQ(e.target.value)} />

        <div className="flex gap-2">
          <button className={tabBtn(tab === "abertas")} onClick={() => setTab("abertas")}>Ordens Abertas</button>
          <button className={tabBtn(tab === "pagas")} onClick={() => setTab("pagas")}>Pagas / Entregues</button>
        </div>

        {orders === null && <p className="text-slate-500">Carregando…</p>}
        {orders && shown.length === 0 && <p className="py-8 text-center text-slate-500">Nenhuma ordem encontrada.</p>}

        <ul className="space-y-3">
          {shown.map((o) => (
            <li key={o.id}>
              <Link to={`/ordens/${o.id}`} className={`block rounded-md border-l-8 bg-white p-4 shadow-sm ${o.paid_at ? "border-gold" : "border-navy"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-lg font-extrabold text-navy">{o.client}</div>
                    <div className="truncate text-sm text-slate-600">{o.part}{o.plate ? ` · ${o.plate}` : ""}</div>
                    <div className="text-xs text-slate-500">Entrada: {fmtDate(o.entry_date)}</div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${statusClass(o.status)}`}>{STATUS_LABELS[o.status]}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-black text-navy">{brl(o.total)}</span>
                  <span className={`text-xs font-bold ${o.paid_at ? "text-green-700" : "text-red-600"}`}>
                    {o.paid_at ? `PAGO em ${fmtDate(o.paid_at)}` : "A RECEBER"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
