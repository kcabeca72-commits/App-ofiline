import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../components/Header";
import { OrderForm } from "../components/OrderForm";
import { getOrder, saveOrder, type ServiceOrder } from "../lib/db";

export default function OrderEdit() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<ServiceOrder | null | undefined>(undefined);

  useEffect(() => {
    getOrder(id).then((o) => setOrder(o ?? null));
  }, [id]);

  return (
    <div className="min-h-screen">
      <Header back={`/ordens/${id}`} />
      <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-black text-navy">EDITAR ORDEM</h1>
        {order === undefined && <p className="text-slate-500">Carregando…</p>}
        {order === null && <p className="text-red-600">Ordem não encontrada.</p>}
        {order && (
          <OrderForm
            initial={order}
            submitLabel="Salvar alterações"
            onSubmit={async (input) => {
              await saveOrder({ ...input, id: order.id });
              navigate(`/ordens/${order.id}`, { replace: true });
            }}
          />
        )}
      </main>
    </div>
  );
}
