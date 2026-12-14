import { Espacio } from "../../espacio";
export const metadata = { title: "Detalle de tarea | Interact2Hack Staff" };
export default async function DetalleTareaPage({ params }: { params: Promise<{ id: string }> }) {
  return <Espacio id={(await params).id} />;
}
