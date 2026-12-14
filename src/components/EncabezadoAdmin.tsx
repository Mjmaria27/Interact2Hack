import { BarraAdmin } from "@/components/admin/BarraAdmin";

/** Barra superior de las pantallas del administrador (sin botones primarios, D-10). */
export function EncabezadoAdmin({ desdeTareas = false }: { desdeTareas?: boolean }) {
  return <BarraAdmin activo={desdeTareas ? "todas" : "tablero"} />;
}
