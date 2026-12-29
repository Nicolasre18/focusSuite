import { cookies } from "next/headers";
import { serverClient } from "@/lib/supabase-server";
import Image from "next/image";
import Link from "next/link";
import { signIn, signOut } from "../auth/actions";
import { SessionNotice } from "./session-notice";
import "./login.css";

const messages = {
  pendiente: "Acceso pendiente. Pide al administrador que verifique tu rol de FocusSuite. Después, vuelve a entrar.",
  denegado: "Esta cuenta necesita una identidad de Keycloak con correo verificado.",
  cancelado: "Cancelaste el inicio de sesión. Puedes volver a intentarlo.",
  error: "No pudimos completar el acceso. Inicia sesión de nuevo desde este navegador.",
  cierre: "No se pudo confirmar el cierre. Vuelve a intentarlo.",
  salida: "Cerraste la sesión de Gestor de tareas. La sesión de Keycloak puede seguir activa.",
  config: "Falta configurar Supabase en este entorno.",
  origen: "Abre FocusSuite en su dominio de producción o en el puerto local 3210.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  let { estado } = await searchParams;
  if (estado === "salida") {
    const jar = await cookies();
    const db = serverClient({ getAll: () => jar.getAll(), setAll: () => {} });
    if (!db || (await db.auth.getClaims()).data?.claims) estado = "cierre";
  }
  const message = typeof estado === "string" && Object.hasOwn(messages, estado)
    ? messages[estado as keyof typeof messages] : "";
  return (
    <main className="sign-in">
      <section>
        <div className="sign-landscape">
          <Image src="/amanecer.png" alt="" fill loading="eager" sizes="(max-width: 560px) 100vw, 500px" />
          <div><Image src="/icon.svg" width={32} height={32} alt="" />FocusSuite</div>
        </div>
        <div className="sign-content">
          <h1>Gestor de tareas</h1>
          <p>Entra para consultar tus proyectos y organizar tu día desde cualquier dispositivo.</p>
          {message && <p className="sign-message" role="status">{message}</p>}
          {estado === "salida" && <SessionNotice />}
          <form action={signIn}><button>Entrar con Keycloak <span aria-hidden="true">→</span></button></form>
          {["pendiente", "denegado", "cierre"].includes(estado ?? "") &&
            <form action={signOut}><button className="sign-out">Cerrar sesión</button></form>}
          <Link href="/">Abrir espacio local</Link>
          <small>Las tareas locales se quedan en este navegador.</small>
        </div>
      </section>
    </main>
  );
}
