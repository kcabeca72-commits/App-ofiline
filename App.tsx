import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import OrderList from "./pages/OrderList";
import OrderNew from "./pages/OrderNew";
import OrderEdit from "./pages/OrderEdit";
import OrderView from "./pages/OrderView";
import Cash from "./pages/Cash";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/ordens" element={<OrderList />} />
      <Route path="/ordens/nova" element={<OrderNew />} />
      <Route path="/ordens/:id" element={<OrderView />} />
      <Route path="/ordens/:id/editar" element={<OrderEdit />} />
      <Route path="/caixa" element={<Cash />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
