import type { NextRequest } from "next/server";
import { actualizarSesion } from "@/server/supabase/proxy";

export async function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/interact2hack-logo\\.png$).*)"],
};
