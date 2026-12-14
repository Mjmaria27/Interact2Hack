import { ContextoAdmin } from "@/components/admin/ContextoAdmin";
import "./admin.css";
import { requerirRol } from "@/server/auth";

// Guarda de rol antes de que empiece el stream de la página (loading.tsx): así una redirección es un 307 real.
// Cada página vuelve a comprobar el rol (defensa en profundidad): los layouts no se re-ejecutan al navegar.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { nombre } = await requerirRol("super_admin", "administrador");
  return (
    <ContextoAdmin nombre={nombre}>
      <div className="admin-ui">{children}</div>
    </ContextoAdmin>
  );
}
