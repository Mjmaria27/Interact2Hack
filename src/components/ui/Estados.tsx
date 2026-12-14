import type { EstadoTarea } from "@/domain/tipos";
export const categorias: Record<EstadoTarea, string> = {
  vencida: "Vencidas",
  por_vencer: "Por vencer",
  pendiente: "Pendientes",
  en_ejecucion: "En ejecución",
  sin_asignar: "Sin asignar",
  terminada: "Terminadas",
};
export function Avance({ cantidad, total }: { cantidad: number; total: number }) {
  return (
    <div className="track" aria-hidden>
      <i style={{ width: (total ? (100 * cantidad) / total : 0) + "%" }} />
    </div>
  );
}
