import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { OrderForm } from "../components/OrderForm";
import { saveOrder } from "../lib/db";

export default function OrderNew() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen">
      <Header back="/ordens" />
      <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-black text-navy">NOVA ORDEM</h1>
        <OrderForm
          submitLabel="Salvar ordem"
          onSubmit={async (input) => {
            const o = await saveOrder(input);
            navigate(`/ordens/${o.id}`, { replace: true });
          }}
        />
      </main>
    </div>
  );
}
