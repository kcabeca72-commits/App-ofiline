import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Header } from "../components/Header";
import { deleteCashEntry, listCash, saveCashEntry, type CashArea, type CashEntry, type CashPayment, type Worker } from "../lib/db";
import { PAYMENT_LABELS, brl, toNum, ui } from "../lib/format";

const WORKERS: Record<CashArea, Worker[]> = { RETIFICA: ["Lima"], TORNEADORA: ["Pedro", "Fernando"] };
const AREA_LABEL: Record<CashArea, string> = { RETIFICA: "Retífica", TORNEADORA: "Torneadora" };
const CASH_METHODS: CashPayment[] = ["dinheiro", "pix", "cartao_debito", "cartao_credito"];

type Period = "dia" | "mes" | "tudo";
const PERIOD_LABEL: Record<Period, string> = { dia: "Hoje", mes: "Mês atual", tudo: "Tudo" };

function inPeriod(iso: string, p: Period) {
  if (p === "tudo") return true;
  const d = new Date(iso);
  const n = new Date();
  if (p === "dia") return d.toDateString() === n.toDateString();
  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}
const balance = (list: CashEntry[]) => list.reduce((a, e) => a + (e.type === "entrada" ? e.amount : -e.amount), 0);

export default function Cash() {
  const [entries, setEntries] = useState<CashEntry[]>([]);
  const [period, setPeriod] = useState<Period>("dia");
  const [areaFilter, setAreaFilter] = useState<"TODAS" | CashArea>("TODAS");

  const [type, setType] = useState<"entrada" | "saida">("entrada");
  const [area, setArea] = useState<CashArea>("RETIFICA");
  const [worker, setWorker] = useState<Worker | "">("Lima");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState<CashPayment | "">("");
  const [err, setErr] = useState("");

  const load = async () => setEntries(await listCash());
  useEffect(() => {
    load();
  }, []);

  function changeArea(a: CashArea) {
    setArea(a);
    setWorker(a === "RETIFICA" ? "Lima" : "");
  }

  async function add() {
    setErr("");
    const value = toNum(amount);
    if (value <= 0) return setErr("Informe um valor maior que zero.");
    if (!description.trim()) return setErr("Informe a descrição.");
    if (area === "TORNEADORA" && !worker) return setErr("Escolha o trabalhador (Pedro ou Fernando).");
    await saveCashEntry({ amount: value, description: description.trim(), type, area, worker: worker || null, payment_method: method || null });
    setAmount("");
    setDescription("");
    setMethod("");
    load();
  }

  async function remove(id: string) {
    if (!window.confirm("Excluir este lançamento?")) return;
    await deleteCashEntry(id);
    load();
  }

  const totalDia = balance(entries.filter((e) => inPeriod(e.created_at, "dia")));
  const totalMes = balance(entries.filter((e) => inPeriod(e.created_at, "mes")));
  const inSel = useMemo(() => entries.filter((e) => inPeriod(e.created_at, period)), [entries, period]);
  const saldoRet = balance(inSel.filter((e) => e.area === "RETIFICA"));
  const saldoTor = balance(inSel.filter((e) => e.area === "TORNEADORA"));
  const shown = inSel.filter((e) => areaFilter === "TODAS" || e.area === areaFilter);

  const chip = (on: boolean) =>
    `flex-1 rounded-md px-3 py-2 text-sm font-bold ${on ? "bg-navy text-white" : "border border-navy text-navy"}`;
  const money = (n: number) => (n < 0 ? "text-red-600" : "text-navy");

  return (
    <div className="min-h-screen">
      <Header back="/" />
      <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-black text-navy">CAIXA / RECEBIMENTOS</h1>

        {/* Resumo */}
        <section className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-navy p-3 text-white"><div className="text-xs opacity-80">Total do dia</div><div className="text-xl font-black text-gold">{brl(totalDia)}</div></div>
          <div className="rounded-lg bg-navy p-3 text-white"><div className="text-xs opacity-80">Total do mês</div><div className="text-xl font-black text-gold">{brl(totalMes)}</div></div>
          <div className="rounded-lg bg-white p-3 shadow-sm"><div className="text-xs text-slate-500">Saldo Retífica ({PERIOD_LABEL[period]})</div><div className={`text-xl font-black ${money(saldoRet)}`}>{brl(saldoRet)}</div></div>
          <div className="rounded-lg bg-white p-3 shadow-sm"><div className="text-xs text-slate-500">Saldo Torneadora ({PERIOD_LABEL[period]})</div><div className={`text-xl font-black ${money(saldoTor)}`}>{brl(saldoTor)}</div></div>
        </section>

        {/* Novo lançamento */}
        <section className="space-y-3 rounded-md border-l-8 border-gold bg-white p-4 shadow-sm">
          <div className="flex gap-2">
            <button className={chip(type === "entrada")} onClick={() => setType("entrada")}>Entrada</button>
            <button className={chip(type === "saida")} onClick={() => setType("saida")}>Saída</button>
          </div>
          <div className="flex gap-2">
            {(Object.keys(AREA_LABEL) as CashArea[]).map((a) => (
              <button key={a} className={chip(area === a)} onClick={() => changeArea(a)}>{AREA_LABEL[a]}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>Valor (R$)</label>
              <input className={ui.input} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <label className={ui.label}>Trabalhador</label>
              <select className={ui.input} value={worker} onChange={(e) => setWorker(e.target.value as Worker | "")}>
                <option value="">—</option>
                {WORKERS[area].map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={ui.label}>Descrição</label>
            <input className={ui.input} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label className={ui.label}>Forma de pagamento</label>
            <select className={ui.input} value={method} onChange={(e) => setMethod(e.target.value as CashPayment | "")}>
              <option value="">—</option>
              {CASH_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_LABELS[m]}</option>)}
            </select>
          </div>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <button onClick={add} className={`${ui.btnGold} w-full text-lg`}>Lançar</button>
        </section>

        {/* Extrato */}
        <section className="space-y-3">
          <h2 className="text-xl font-black text-navy">EXTRATO</h2>
          <div className="flex gap-2">
            {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
              <button key={p} className={chip(period === p)} onClick={() => setPeriod(p)}>{PERIOD_LABEL[p]}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className={chip(areaFilter === "TODAS")} onClick={() => setAreaFilter("TODAS")}>Todas</button>
            <button className={chip(areaFilter === "RETIFICA")} onClick={() => setAreaFilter("RETIFICA")}>Retífica</button>
            <button className={chip(areaFilter === "TORNEADORA")} onClick={() => setAreaFilter("TORNEADORA")}>Torneadora</button>
          </div>

          {shown.length === 0 && <p className="py-6 text-center text-slate-500">Nenhum lançamento no período.</p>}
          <ul className="space-y-2">
            {shown.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{e.description}</div>
                  <div className="text-xs text-slate-500">
                    {AREA_LABEL[e.area]}{e.worker ? ` · ${e.worker}` : ""}{e.payment_method ? ` · ${PAYMENT_LABELS[e.payment_method]}` : ""}
                    {" · "}{new Date(e.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </div>
                </div>
                <div className={`font-black ${e.type === "entrada" ? "text-navy" : "text-red-600"}`}>
                  {e.type === "entrada" ? "+" : "−"} {brl(e.amount)}
                </div>
                <button onClick={() => remove(e.id)} aria-label="Excluir lançamento"><Trash2 className="h-5 w-5 text-red-600" /></button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
