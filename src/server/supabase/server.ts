import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { leerEntornoSupabase } from "./env";
import { opcionesCookieSesion } from "./cookies";

/** Cliente de Supabase con la sesión del usuario (clave publicable + RLS). Nunca usa service_role. */
export async function crearClienteServidor() {
  // cookies() primero: marca la ruta como dinámica y evita evaluarla durante el build.
  const almacen = await cookies();
  const env = leerEntornoSupabase();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) =>
            almacen.set(name, value, opcionesCookieSesion(options)),
          );
        } catch {
          // Desde un Server Component no se pueden escribir cookies: el proxy renueva la sesión.
        }
      },
    },
  });
}
