import { redirect } from "next/navigation";
import { crearClienteServidor } from "./supabase/server";
import { rutaInicial } from "@/domain/permisos";
import type { Perfil, Rol } from "@/domain/tipos";

/** Perfil del usuario autenticado, o null si no hay sesión o la cuenta está dada de baja. */
export async function obtenerPerfilActual(): Promise<Perfil | null> {
  const supabase = await crearClienteServidor();
  // getUser valida el token con Supabase Auth (no confía solo en la cookie).
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("*")
    .eq("auth_id", data.user.id)
    .is("eliminado_en", null)
    .maybeSingle();
  return (perfil as Perfil | null) ?? null;
}

/** Exige sesión y perfil activo; si no, redirige a /login. */
export async function requerirSesion(): Promise<Perfil> {
  const perfil = await obtenerPerfilActual();
  if (!perfil) redirect("/login");
  return perfil;
}

/** Exige uno de los roles indicados; si el rol no corresponde, redirige a su inicio. */
export async function requerirRol(...roles: Rol[]): Promise<Perfil> {
  const perfil = await requerirSesion();
  if (!roles.includes(perfil.rol)) redirect(rutaInicial(perfil.rol));
  return perfil;
}
