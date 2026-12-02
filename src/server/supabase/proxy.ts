import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { leerEntornoSupabase } from "./env";
import { opcionesCookieSesion } from "./cookies";

const RUTAS_PUBLICAS = ["/login"];

/**
 * Renueva la sesión en cada petición y redirige a /login si no hay sesión válida.
 * Es solo la primera barrera: cada página y acción vuelve a comprobar sesión y rol (src/server/auth.ts).
 */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const env = leerEntornoSupabase();
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) =>
          respuesta.cookies.set(name, value, opcionesCookieSesion(options)),
        );
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const haySesion = Boolean(data?.claims);
  const esPublica = RUTAS_PUBLICAS.some((r) => request.nextUrl.pathname.startsWith(r));

  if (!haySesion && !esPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return respuesta;
}
