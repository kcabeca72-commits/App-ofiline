import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import type { OrderInput, OrderPayment, OrderStatus, ServiceOrder } from "../lib/db";
import { PAYMENT_LABELS, STATUS_LABELS, brl, dateFromIso, isoFromDate, todayStr, toNum, ui } from "../lib/format";

const COMMON_SERVICES = ["Plaina", "Vedação", "Troca de guias", "Descarbonização", "Jateamento", "Retífica de válvulas", "Solda"];

// Reduz a foto (máx. 1280 px, JPEG) antes de salvar em base64, para não lotar o armazenamento.
async function fileToDataUrl(file: File, max = 1280, quality = 0.72): Promise<string> {
  const src = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("Imagem inválida"));
    i.src = src;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

type Props = { initial?: ServiceOrder; submitLabel: string; onSubmit: (input: OrderInput) => Promise<void> };

export function OrderForm({ initial, submitLabel, onSubmit }: Props) {
  const [client, setClient] = useState(initial?.client ?? "");
  const [part, setPart] = useState(initial?.part ?? "");
  const [plate, setPlate] = useState(initial?.plate ?? "");
  const [entryDate, setEntryDate] = useState(initial?.entry_date ?? todayStr());
  const [status, setStatus] = useState<OrderStatus>(initial?.status ?? "pendente");
  const [services, setServices] = useState<string[]>(initial?.services ?? []);
  const [customService, setCustomService] = useState("");
  const [parts, setParts] = useState(initial?.parts.map((p) => ({ name: p.name, price: String(p.price) })) ?? []);
  const [extras, setExtras] = useState(initial?.extra_values.map((e) => ({ name: e.name, value: String(e.value) })) ?? []);
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [paid, setPaid] = useState(initial ? initial.paid_at !== null : false);
  const [payDate, setPayDate] = useState(initial?.paid_at ? dateFromIso(initial.paid_at) : todayStr());
  const [method, setMethod] = useState<OrderPayment | "">(initial?.payment_method ?? "");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const total = parts.reduce((a, p) => a + toNum(p.price), 0) + extras.reduce((a, e) => a + toNum(e.value), 0);

  const toggleService = (s: string) =>
    setServices(services.includes(s) ? services.filter((x) => x !== s) : [...services, s]);

  function addCustomService() {
    const v = customService.trim();
    if (v && !services.includes(v)) setServices([...services, v]);
    setCustomService("");
  }

  async function onPhotos(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    try {
      const urls = await Promise.all(files.map((f) => fileToDataUrl(f)));
      setPhotos((p) => [...p, ...urls]);
    } catch {
      setErr("Não foi possível ler uma das fotos.");
    }
  }

  async function submit() {
    setErr("");
    if (!client.trim()) return setErr("Informe o nome do cliente.");
    if (!part.trim()) return setErr("Informe a peça.");
    if (paid && !method) return setErr("Escolha a forma de pagamento para marcar como paga.");
    setSaving(true);
    try {
      await onSubmit({
        id: initial?.id,
        client: client.trim(),
        part: part.trim(),
        plate: plate.trim(),
        entry_date: entryDate,
        status,
        services,
        parts: parts.filter((p) => p.name.trim() || toNum(p.price)).map((p) => ({ name: p.name.trim(), price: toNum(p.price) })),
        extra_values: extras.filter((x) => x.name.trim() || toNum(x.value)).map((x) => ({ name: x.name.trim(), value: toNum(x.value) })),
        photos,
        notes: notes.trim(),
        paid_at: paid ? isoFromDate(payDate || todayStr()) : null,
        payment_method: method || null,
      });
    } catch {
      setErr("Erro ao salvar. Tente novamente.");
      setSaving(false);
    }
  }

  const chip = (on: boolean) =>
    `rounded-full px-3 py-2 text-sm font-bold ${on ? "bg-navy text-white" : "border border-navy text-navy"}`;

  return (
    <div className="space-y-5">
      <div>
        <label className={ui.label}>Cliente *</label>
        <input className={ui.input} value={client} onChange={(e) => setClient(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={ui.label}>Peça *</label>
          <input className={ui.input} placeholder="Cabeçote, Bloco, Motor…" value={part} onChange={(e) => setPart(e.target.value)} />
        </div>
        <div>
          <label className={ui.label}>Placa</label>
          <input className={ui.input} value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={ui.label}>Data de entrada</label>
          <input type="date" className={ui.input} value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
        </div>
        <div>
          <label className={ui.label}>Status</label>
          <select className={ui.input} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
            {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((k) => (
              <option key={k} value={k}>{STATUS_LABELS[k]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Serviços */}
      <section>
        <label className={ui.label}>Serviços solicitados</label>
        <div className="mb-2 flex flex-wrap gap-2">
          {COMMON_SERVICES.map((s) => (
            <button key={s} type="button" className={chip(services.includes(s))} onClick={() => toggleService(s)}>{s}</button>
          ))}
          {services.filter((s) => !COMMON_SERVICES.includes(s)).map((s) => (
            <button key={s} type="button" className={`${chip(true)} flex items-center gap-1`} onClick={() => toggleService(s)}>
              {s} <Trash2 className="h-3 w-3" />
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className={ui.input} placeholder="Outro serviço…" value={customService}
            onChange={(e) => setCustomService(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomService(); } }} />
          <button type="button" onClick={addCustomService} className={ui.btnGold} aria-label="Adicionar serviço"><Plus className="h-5 w-5" /></button>
        </div>
      </section>

      {/* Peças compradas */}
      <section>
        <label className={ui.label}>Peças compradas</label>
        <div className="space-y-2">
          {parts.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <input className={ui.input} placeholder="Nome da peça" value={p.name}
                onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <input className={`${ui.input} w-28`} inputMode="decimal" placeholder="R$" value={p.price}
                onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
              <button type="button" onClick={() => setParts(parts.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="h-5 w-5 text-red-600" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setParts([...parts, { name: "", price: "" }])} className={`${ui.btnOutline} mt-2 w-full`}>+ Adicionar peça</button>
      </section>

      {/* Serviços / extras */}
      <section>
        <label className={ui.label}>Valores dos serviços / extras</label>
        <p className="mb-2 text-xs text-slate-500">
          Referência: válvulas R$ 12 cada (8v = R$ 100); plaina em torno de R$ 200 a R$ 220.
        </p>
        <div className="mb-2 flex flex-wrap gap-2">
          <button type="button" className={chip(false)} onClick={() => setExtras([...extras, { name: "Retífica de válvulas (8v)", value: "100" }])}>+ Válvulas 8v · R$ 100</button>
          <button type="button" className={chip(false)} onClick={() => setExtras([...extras, { name: "Plaina", value: "200" }])}>+ Plaina · R$ 200</button>
        </div>
        <div className="space-y-2">
          {extras.map((x, i) => (
            <div key={i} className="flex items-center gap-2">
              <input className={ui.input} placeholder="Serviço" value={x.name}
                onChange={(e) => setExtras(extras.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
              <input className={`${ui.input} w-28`} inputMode="decimal" placeholder="R$" value={x.value}
                onChange={(e) => setExtras(extras.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)))} />
              <button type="button" onClick={() => setExtras(extras.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="h-5 w-5 text-red-600" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setExtras([...extras, { name: "", value: "" }])} className={`${ui.btnOutline} mt-2 w-full`}>+ Adicionar valor</button>
      </section>

      <div className="flex items-center justify-between rounded-md bg-navy p-4 text-white">
        <span className="font-bold">TOTAL</span>
        <span className="text-2xl font-black text-gold">{brl(total)}</span>
      </div>

      {/* Pagamento */}
      <section className="space-y-3 rounded-md border border-slate-300 bg-white p-4">
        <label className="flex items-center gap-3 font-bold text-navy">
          <input type="checkbox" className="h-6 w-6" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
          OS paga
        </label>
        <div className="grid grid-cols-2 gap-3">
          {paid && (
            <div>
              <label className={ui.label}>Data do pagamento</label>
              <input type="date" className={ui.input} value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </div>
          )}
          <div className={paid ? "" : "col-span-2"}>
            <label className={ui.label}>Forma de pagamento</label>
            <select className={ui.input} value={method} onChange={(e) => setMethod(e.target.value as OrderPayment | "")}>
              <option value="">—</option>
              {(Object.keys(PAYMENT_LABELS) as OrderPayment[]).map((k) => (
                <option key={k} value={k}>{PAYMENT_LABELS[k]}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Fotos */}
      <section>
        <label className={ui.label}>Fotos da peça</label>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((src, i) => (
            <div key={i} className="relative">
              <img src={src} alt="" className="aspect-square w-full rounded-md object-cover" />
              <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 rounded-full bg-white p-1 shadow" aria-label="Remover foto">
                <Trash2 className="h-4 w-4 text-red-600" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className={`${ui.btnOutline} flex items-center justify-center gap-2`} onClick={() => cameraRef.current?.click()}>
            <Camera className="h-5 w-5" /> Tirar foto
          </button>
          <button type="button" className={`${ui.btnOutline} flex items-center justify-center gap-2`} onClick={() => galleryRef.current?.click()}>
            <ImageIcon className="h-5 w-5" /> Galeria
          </button>
        </div>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhotos} />
        <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} />
      </section>

      <div>
        <label className={ui.label}>Observações</label>
        <textarea className={ui.input} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {err && <p role="alert" className="rounded-md border border-red-600 p-3 text-sm text-red-600">{err}</p>}
      <button type="button" onClick={submit} disabled={saving} className={`${ui.btnGold} w-full text-lg`}>
        {saving ? "Salvando…" : submitLabel}
      </button>
    </div>
  );
}
