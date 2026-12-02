import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/server/auth";
import { rutaInicial } from "@/domain/permisos";

export default async function Home() {
  const perfil = await obtenerPerfilActual();
  redirect(perfil ? rutaInicial(perfil.rol) : "/login");
}
