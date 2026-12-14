import { Campana } from "./avisos";
import { ActualizarVista } from "@/components/ActualizarVista";
import { crearClienteServidor } from "@/server/supabase/server";
import { formatearFechaHora } from "@/domain/formato";
import Link from "next/link";
import { Marca } from "@/components/ui/Marca";
import { requerirRol } from "@/server/auth";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { cerrarSesion } from "../login/actions";
import "./estudiante.css";
export default async function EstudianteLayout({ children }: { children: React.ReactNode }) {
  const { id, nombre } = await requerirRol("estudiante");
  const db = await crearClienteServidor();
  const { data, error } = await db
    .from("avisos_asignacion")
    .select("id,tarea_id,creado_en,leido_en,tareas!inner(descripcion)")
    .eq("estudiante_id", id)
    .order("creado_en", { ascending: false })
    .returns<
      {
        id: string;
        tarea_id: string;
        creado_en: string;
        leido_en: string | null;
        tareas: { descripcion: string };
      }[]
    >();
  const avisos = error
    ? null
    : data.map((a) => ({
        id: a.id,
        tarea: a.tarea_id,
        titulo: a.tareas.descripcion,
        fecha: formatearFechaHora(a.creado_en),
        leido: !!a.leido_en,
      }));
  const iniciales = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <div className="estudiante">
      <ActualizarVista />
      <header>
        <div>
          <Marca />
          <div className="profile">
            <Campana avisos={avisos} />
            <Link href="/cuenta" aria-label={"Mi cuenta: " + nombre}>
              <span className="avatar">{iniciales}</span>
              <span className="muted">{nombre} · Estudiante</span>
            </Link>
            <form action={cerrarSesion}>
              <BotonEnvio variante="secundario" textoCargando="Saliendo…">
                Salir
              </BotonEnvio>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
