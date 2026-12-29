"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { signIn, signOut } from "./auth/actions";
import { accountAction, sameAccount } from "./cuenta/actions";
import { InvalidChange } from "@/lib/domain/workspace";
import { loadWorkspace, saveChange } from "@/lib/local-workspace";
import { colors, type Change, type WorkspaceData } from "@/lib/domain/workspace";
import { Icon, type IconName } from "./icons";
import { currentSection, Navigation, projectSection } from "./navigation";
import { EditDialog, type Editor } from "./project-dialog";
import { Archive, ProjectActions, ProjectMark } from "./project-content";
import { TaskViews } from "./task-board";
import { localDay } from "@/lib/domain/board";
import { civil } from "@/lib/domain/planning";
import { Labels } from "./labels";

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function useToday() {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    let timer: number;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setToday(localDay(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return today;
}

function EmptyIcon({ icon }: { icon: IconName }) {
  return (
    <div className="paper-stack" aria-hidden="true">
      <span><Icon name={icon} size={29} /></span>
    </div>
  );
}

export default function Workspace({ account = false }: { account?: boolean }) {
  const [userId, setUserId] = useState("");
  const [problem, setProblem] = useState("");
  const space = account ? "Mi cuenta" : "Espacio local";
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");
  const [data, setData] = useState<WorkspaceData>({ projects: [], tasks: [], labels: [] });
  const [editor, setEditor] = useState<Editor | null>(null);
  const projects = data.projects.filter((project) => !project.archived);
  const [storage, setStorage] = useState<"loading" | "ready" | "failed" | "blocked">("loading");
  const [attempt, setAttempt] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const interrupted = useRef<HTMLDialogElement>(null);
  const info = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const section = currentSection(hash, projects);
  const today = useToday();
  const isDay = section.id === "mi-dia";
  const planning = section.id === "mi-dia" || section.id === "proximas" || section.id === "calendario"
    ? section.id : undefined;
  const current = projects.find((project) => projectSection(project).id === section.id);
  const archive = section.id === "archivados";
  const tags = section.id === "etiquetas";
  const ready = storage === "ready";
  const openForm = () => setEditor({ kind: "project" });
  const navigation = { active: section.id, projects, ready, openForm };

  useEffect(() => {
    let active = true;
    queueMicrotask(async () => {
      if (!active) return;
      try {
        if (account) {
          const result = await accountAction();
          if (!active) return;
          if ("problem" in result) {
            setProblem(result.problem);
            setStorage("failed");
            return;
          }
          setUserId(result.userId);
          setData(result.data);
          setStorage("ready");
          return;
        }
        const saved = await loadWorkspace(() => { if (active) setStorage("blocked"); });
        if (!active) return;
        setData(saved);
        setStorage("ready");
      } catch {
        if (active) setStorage("failed");
      }
    });
    return () => { active = false; };
  }, [attempt, account]);

  useEffect(() => {
    const focusHeading = () => {
      menu.current?.close();
      title.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", focusHeading);
    return () => window.removeEventListener("hashchange", focusHeading);
  }, []);

  useEffect(() => {
    if (!account) return;
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("focus-a-session") : null;
    const refresh = () => window.location.reload();
    let active = true;
    const check = async () => {
      if (!userId) return;
      const valid = await sameAccount(userId).catch(() => null);
      if (!active) return;
      if (valid === null) interrupted.current?.showModal();
      else if (!valid) refresh();
      else interrupted.current?.close();
    };
    const dialog = interrupted.current;
    dialog?.addEventListener("click", check);
    window.addEventListener("focus", check);
    if (channel) channel.onmessage = refresh;
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      dialog?.removeEventListener("click", check);
      window.removeEventListener("focus", check);
      channel?.close();
      window.removeEventListener("pageshow", restore);
    };
  }, [account, userId]);

  async function save(change: Change) {
    const result = account ? await accountAction(userId, change) : await saveChange(change);
    if ("problem" in result) {
      if (result.invalid) throw new InvalidChange(result.problem, result.field);
      setEditor(null);
      setData({ projects: [], tasks: [], labels: [] });
      setProblem(result.problem);
      setStorage("failed");
      throw new Error(result.problem);
    }
    setData(result.data);
    if (change.type === "project") location.hash = "proyecto-" + result.id;
    if (change.type === "archive-project") {
      location.hash = change.archived ? "archivados" : "proyecto-" + result.id;
    }
    return result;
  }

  const localDetails = (
    <button className="local-details" onClick={() => info.current?.showModal()}>
      <Icon name="device" size={22} />
      <span>{space}<small>{account ? "Supabase" : ready ? "Solo en este navegador" : storage === "failed" ? "Sin acceso a los datos" : "Abriendo…"}</small></span>
      <Icon name="info" size={17} />
    </button>
  );

  return (
    <div className="workspace" data-collapsed={collapsed}>
      <aside className="rail">
        <Navigation {...navigation} />
        {localDetails}
      </aside>
      <dialog className="drawer" ref={menu} aria-label="Menú">
        <Navigation {...navigation} closeMenu={() => menu.current?.close()} />
        {localDetails}
      </dialog>

      <main className="desk">
        <div className="toolbar">
          <button className="square rail-toggle" onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed} aria-label={collapsed ? "Mostrar barra lateral" : "Ocultar barra lateral"}>
            <Icon name="sidebar" />
          </button>
          <button className="square menu-toggle" aria-label="Abrir menú" onClick={() => menu.current?.showModal()}>
            <Icon name="menu" size={23} />
          </button>
          <div className="trail">
            <button onClick={() => info.current?.showModal()}>{space}</button>
            <Icon name="right" size={15} />
            <strong>{section.name}</strong>
          </div>
          {!account && <Link href="/login" className="account-access">Entrar</Link>}
          {account && <form action={signOut} className="account-access"><button>Cerrar sesión</button></form>}
          <Link href="/ejemplo" className="demo-link" aria-label="Ver ejemplo">
            <Icon name="play" size={17} /><span>Ver ejemplo</span>
          </Link>
          <a className="square" href="#notificaciones" aria-label="Notificaciones"
            aria-current={section.id === "notificaciones" ? "page" : undefined}>
            <Icon name="bell" size={21} />
          </a>
        </div>

        <div className="content" data-planning={planning}>
          <div className={isDay ? "day-cover" : current ? "project-head" : "view-title"}
            style={current ? { borderColor: colors[current.color] } : undefined}>
            {current && <ProjectMark project={current} />}
            {isDay && <Image src="/amanecer.png" alt="" fill sizes="(max-width: 800px) 100vw, 85vw" loading="eager" />}
            <div>
              <h1 tabIndex={-1} ref={title}>{section.name}</h1>
              {isDay && <p>{ready && civil(today).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}</p>}
              {current?.description && <p>{current.description}</p>}
            </div>
            {current && <ProjectActions project={current} open={setEditor} />}
          </div>

          {ready && current && <TaskViews key={current.id} project={current} today={today} data={data} save={save} open={setEditor} />}
          {ready && planning && (projects.length > 0 || !isDay) &&
            <TaskViews key={planning} planning={planning} today={today} data={data} save={save} open={setEditor} />}
          {isDay && (
            <h2 className="tasks-heading">{projects.length ? "Mis proyectos" : "Tareas de hoy"}{ready && <span>{projects.length}</span>}</h2>
          )}

          {ready && tags && <Labels labels={data.labels} save={save} />}
          {ready && archive && <Archive data={data} open={setEditor} />}
          {!current && !archive && ready && projects.length > 0 && isDay && (
            <div className="day-projects">
              {projects.map((project) => (
                <a key={project.id} aria-label={"Abrir proyecto " + project.name} href={"#" + projectSection(project).id}>
                  <ProjectMark project={project} />
                  <strong>{project.name}</strong>
                  <Icon name="right" size={18} />
                </a>
              ))}
            </div>
          )}

          {(!ready || (!current && !archive && !tags && (!planning || (isDay && !projects.length)))) && (
          <div className="empty" aria-live="polite">
            {storage === "loading" && <p>Abriendo {space}…</p>}
            {storage === "blocked" && (
              <>
                <EmptyIcon icon="device" />
                <h2>Otra pestaña está usando el espacio local</h2>
                <p>Cierra las otras pestañas de FocusSuite. La actualización continuará automáticamente.</p>
              </>
            )}
            {storage === "failed" && (
              <>
                <EmptyIcon icon="device" />
                {account ? <>
                  <h2>Cuenta de FocusSuite</h2>
                  <p role="alert">{problem || "No se pudo conectar con Supabase."}</p>
                  <form action={signIn}><button className="primary">Entrar con Keycloak</button></form>
                  <Link className="alternative" href="/">Abrir espacio local</Link>
                </> : <>
                <h2>No se pudo abrir el espacio local</h2>
                <p>Permite que el navegador guarde datos y cierra otras pestañas de FocusSuite antes de reintentar.</p></>}
                <button className="primary" onClick={() => { setStorage("loading"); setAttempt(attempt + 1); }}>Reintentar</button>
              </>
            )}
            {ready && (
              <>
                <EmptyIcon icon={isDay ? "check" : section.icon} />
                <h2>{isDay && !projects.length ? "Tu día está despejado" : section.empty}</h2>
                {isDay && !projects.length && <p>Crea tu primer proyecto para empezar a organizar tus tareas.</p>}
                {!projects.length && section.id !== "notificaciones" && (
                  <button className="primary" onClick={openForm}><Icon name="plus" />Crear proyecto</button>
                )}
                {projects.length > 0 && (
                  <a className="alternative" href="#mi-dia">
                    Volver a Mi día<Icon name="right" size={16} />
                  </a>
                )}
              </>
            )}
          </div>
          )}
        </div>
      </main>

      {editor && <EditDialog account={account} labels={data.labels} editor={editor} save={save} close={() => setEditor(null)} />}
      {account && <dialog className="popup session-interrupted" ref={interrupted} onCancel={event => event.preventDefault()}>
        <h2>No pudimos verificar tu sesión</h2>
        <p>Revisa tu conexión y vuelve a intentarlo para continuar sin perder el borrador.</p>
        <button className="primary">Reintentar</button>
      </dialog>}
      <dialog className="popup" ref={info} aria-labelledby="local-title">
        <h2 id="local-title">{space}</h2>
        {account ? <p>Los cambios se guardan en Supabase con tu cuenta.</p> : <>
        <p>Tus proyectos se guardan solo en este navegador. Quien use este perfil también puede verlos. No se sincronizan con otros dispositivos.</p>
        <p>Si borras los datos del sitio, perderás los proyectos guardados aquí.</p></>}
        <div className="actions"><Link href={account ? "/" : "/login"}>{account ? "Abrir espacio local" : "Abrir mi cuenta"}</Link><button className="primary" onClick={() => info.current?.close()}>Entendido</button></div>
      </dialog>
    </div>
  );
}
