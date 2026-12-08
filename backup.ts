import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { CASH, ORDERS, clearStore, getAll, putItem, type CashEntry, type ServiceOrder } from "./db";

const APP_ID = "kbeca-oficina-backup";

export interface BackupData {
  app: string;
  version: number;
  exported_at: string;
  orders: ServiceOrder[];
  cash_entries: CashEntry[];
}

export async function downloadBackup(): Promise<void> {
  const data: BackupData = {
    app: APP_ID,
    version: 1,
    exported_at: new Date().toISOString(),
    orders: await getAll<ServiceOrder>(ORDERS),
    cash_entries: await getAll<CashEntry>(CASH),
  };
  const json = JSON.stringify(data);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const name = `backup-kbeca-${stamp}.json`;

  // APK (Capacitor): grava o arquivo e abre o menu de compartilhar (Drive, WhatsApp, Arquivos…)
  if (Capacitor.isNativePlatform()) {
    const r = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: "Backup K-BEÇA", url: r.uri, dialogTitle: "Salvar backup" });
    return;
  }

  const blob = new Blob([json], { type: "application/json" });
  const file = new File([blob], name, { type: "application/json" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Backup K-BEÇA" });
      return;
    } catch {
      /* cancelou: baixa direto */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function parseBackup(file: File): Promise<BackupData> {
  let data: Partial<BackupData>;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("Arquivo inválido: não é um JSON.");
  }
  if (data.app !== APP_ID || !Array.isArray(data.orders) || !Array.isArray(data.cash_entries)) {
    throw new Error("Este arquivo não é um backup da K-BEÇA.");
  }
  return data as BackupData;
}

const normalize = (o: ServiceOrder): ServiceOrder => ({
  ...o,
  plate: o.plate ?? "",
  services: o.services ?? [],
  parts: o.parts ?? [],
  extra_values: o.extra_values ?? [],
  photos: o.photos ?? [],
  notes: o.notes ?? "",
  paid_at: o.paid_at ?? null,
  payment_method: o.payment_method ?? null,
  updated_at: o.updated_at ?? o.created_at,
});

/** mode "merge": soma ao que já existe (OS mais recente vence). "replace": apaga tudo e restaura. */
export async function applyBackup(data: BackupData, mode: "merge" | "replace") {
  if (mode === "replace") {
    await clearStore(ORDERS);
    await clearStore(CASH);
    for (const o of data.orders) await putItem(ORDERS, normalize(o));
    for (const c of data.cash_entries) await putItem(CASH, c);
  } else {
    const curOrders = new Map((await getAll<ServiceOrder>(ORDERS)).map((o) => [o.id, o]));
    const curCash = new Set((await getAll<CashEntry>(CASH)).map((c) => c.id));
    for (const o of data.orders) {
      const cur = curOrders.get(o.id);
      if (!cur || (o.updated_at ?? "") > cur.updated_at) await putItem(ORDERS, normalize(o));
    }
    for (const c of data.cash_entries) if (!curCash.has(c.id)) await putItem(CASH, c);
  }
  return { orders: data.orders.length, cash: data.cash_entries.length };
}
