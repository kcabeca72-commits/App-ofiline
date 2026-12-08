// Banco local 100% offline (IndexedDB). Nenhuma chamada de rede.

export type OrderStatus = "pendente" | "andamento" | "finalizado" | "entregue";
export type OrderPayment = "dinheiro" | "pix" | "cartao_debito" | "cartao_credito" | "faturado";
export type CashPayment = "dinheiro" | "pix" | "cartao_debito" | "cartao_credito";
export type CashArea = "RETIFICA" | "TORNEADORA";
export type Worker = "Lima" | "Pedro" | "Fernando";

export interface ServiceOrder {
  id: string;
  client: string;
  part: string;
  plate: string;
  services: string[];
  parts: { name: string; price: number }[];
  extra_values: { name: string; value: number }[];
  total: number; // soma de parts.price + extra_values.value
  status: OrderStatus;
  paid_at: string | null; // diferente de null = PAGA
  payment_method: OrderPayment | null;
  photos: string[]; // base64 (data URL)
  entry_date: string; // YYYY-MM-DD
  notes: string;
  created_at: string;
  updated_at: string;
}

export type OrderInput = Omit<ServiceOrder, "id" | "total" | "created_at" | "updated_at"> & { id?: string };

export interface CashEntry {
  id: string;
  amount: number;
  description: string;
  type: "entrada" | "saida";
  area: CashArea;
  worker: Worker | null;
  payment_method: CashPayment | null;
  created_at: string;
}

const DB_NAME = "kbeca-oficina";
const DB_VERSION = 1;
export const ORDERS = "service_orders";
export const CASH = "cash_entries";
type Store = typeof ORDERS | typeof CASH;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ORDERS)) db.createObjectStore(ORDERS, { keyPath: "id" });
        if (!db.objectStoreNames.contains(CASH)) db.createObjectStore(CASH, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run<T>(store: Store, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const getAll = <T>(s: Store) => run<T[]>(s, "readonly", (st) => st.getAll() as IDBRequest<T[]>);
export const putItem = (s: Store, item: unknown) => run(s, "readwrite", (st) => st.put(item));
export const clearStore = (s: Store) => run(s, "readwrite", (st) => st.clear());

// ---------- Ordens de serviço ----------
const round2 = (n: number) => Math.round(n * 100) / 100;

export function calcTotal(parts: { price: number }[], extras: { value: number }[]): number {
  const p = parts.reduce((a, x) => a + (Number(x.price) || 0), 0);
  const e = extras.reduce((a, x) => a + (Number(x.value) || 0), 0);
  return round2(p + e);
}

export async function listOrders(): Promise<ServiceOrder[]> {
  const all = await getAll<ServiceOrder>(ORDERS);
  return all.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export const getOrder = (id: string) =>
  run<ServiceOrder | undefined>(ORDERS, "readonly", (st) => st.get(id) as IDBRequest<ServiceOrder | undefined>);
export const deleteOrder = (id: string) => run(ORDERS, "readwrite", (st) => st.delete(id));

/** Cria ou atualiza a OS e recalcula o total automaticamente. */
export async function saveOrder(input: OrderInput): Promise<ServiceOrder> {
  const now = new Date().toISOString();
  const prev = input.id ? await getOrder(input.id) : undefined;
  const order: ServiceOrder = {
    ...input,
    id: input.id ?? newId(),
    created_at: prev?.created_at ?? now,
    updated_at: now,
    total: calcTotal(input.parts, input.extra_values),
  };
  await putItem(ORDERS, order);
  return order;
}

// ---------- Caixa ----------
export const listCash = async (): Promise<CashEntry[]> =>
  (await getAll<CashEntry>(CASH)).sort((a, b) => b.created_at.localeCompare(a.created_at));

export async function saveCashEntry(input: Omit<CashEntry, "id" | "created_at">): Promise<CashEntry> {
  const entry: CashEntry = { ...input, id: newId(), created_at: new Date().toISOString() };
  await putItem(CASH, entry);
  return entry;
}
export const deleteCashEntry = (id: string) => run(CASH, "readwrite", (st) => st.delete(id));
