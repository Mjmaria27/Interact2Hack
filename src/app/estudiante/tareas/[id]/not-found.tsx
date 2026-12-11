import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";

export default function TareaNoDisponible() {
  return (
    <main id="contenido" className="i2h-pagina">
      <h1>Tarea no disponible</h1>
      <Alerta>Desde Mis tareas puedes consultar tus asignaciones vigentes.</Alerta>
      <BotonEnlace href="/estudiante" variante="enlace">Volver a mis tareas</BotonEnlace>
    </main>
  );
}
