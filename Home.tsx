import { useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Download, Upload, Wallet } from "lucide-react";
import { Header } from "../components/Header";
import { applyBackup, downloadBackup, parseBackup, type BackupData } from "../lib/backup";
import { ui } from "../lib/format";

export default function Home() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<BackupData | null>(null);

  async function onBackup() {
    setBusy(true);
    try {
      await downloadBackup();
      setMsg({ ok: true, text: "Backup gerado. Guarde o arquivo em local seguro." });
    } catch {
      setMsg({ ok: false, text: "Não foi possível gerar o backup." });
    } finally {
      setBusy(false);
    }
  }

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setPending(await parseBackup(file));
      setMsg(null);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Falha ao ler o arquivo." });
    }
  }

  async function onRestore(mode: "merge" | "replace") {
    if (!pending) return;
    if (mode === "replace" && !window.confirm("Isso APAGA todos os dados atuais deste aparelho e coloca os do backup. Continuar?")) return;
    setBusy(true);
    try {
      const r = await applyBackup(pending, mode);
      setMsg({ ok: true, text: `Backup ${mode === "merge" ? "mesclado" : "restaurado"}: ${r.orders} OS e ${r.cash} lançamentos.` });
      setPending(null);
    } catch {
      setMsg({ ok: false, text: "Falha ao restaurar o backup." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-xl space-y-4 px-4 py-8">
        <Link to="/ordens" className="flex items-center gap-4 rounded-lg bg-navy p-6 text-white shadow active:scale-[0.99]">
          <ClipboardList className="h-12 w-12 text-gold" />
          <span className="text-2xl font-black">Ordens de Serviço</span>
        </Link>
        <Link to="/caixa" className="flex items-center gap-4 rounded-lg bg-gold p-6 text-navy shadow active:scale-[0.99]">
          <Wallet className="h-12 w-12" />
          <span className="text-2xl font-black">Caixa / Recebimentos</span>
        </Link>

        <section className="space-y-3 pt-6">
          <h2 className="text-xl font-black text-navy">BACKUP</h2>
          <p className="text-sm text-slate-600">
            Os dados ficam só neste aparelho. Faça backup com frequência e guarde o arquivo (Drive, WhatsApp, e-mail).
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onBackup} disabled={busy} className={`${ui.btnNavy} flex flex-col items-center gap-2 py-4`}>
              <Download className="h-6 w-6" /> Fazer backup
            </button>
            <button onClick={() => fileRef.current?.click()} disabled={busy} className={`${ui.btnGold} flex flex-col items-center gap-2 py-4`}>
              <Upload className="h-6 w-6" /> Restaurar backup
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onPickFile} />

          {pending && (
            <div className="space-y-3 rounded-md border-2 border-navy bg-white p-4">
              <p className="font-bold text-navy">
                Backup com {pending.orders.length} OS e {pending.cash_entries.length} lançamentos.
              </p>
              <button onClick={() => onRestore("merge")} disabled={busy} className={`${ui.btnNavy} w-full`}>
                Mesclar com o que já tenho
              </button>
              <button onClick={() => onRestore("replace")} disabled={busy} className={`${ui.btnDanger} w-full`}>
                Substituir tudo
              </button>
              <button onClick={() => setPending(null)} className="w-full py-2 font-bold text-slate-600">Cancelar</button>
            </div>
          )}

          {msg && (
            <p role="status" className={`rounded-md border p-3 text-sm ${msg.ok ? "border-navy text-navy" : "border-red-600 text-red-600"}`}>
              {msg.text}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
