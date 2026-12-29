import Image from "next/image";
import { Icon, type IconName } from "./icons";
import { colors, type Project } from "@/lib/domain/workspace";

type Section = { id: string; name: string; icon: IconName; color?: string; empty: string };

const views: Section[] = [
  { id: "mi-dia", name: "Mi día", icon: "sun", empty: "No tienes tareas para hoy" },
  { id: "proximas", name: "Próximas", icon: "upcoming", empty: "No hay tareas próximas" },
  { id: "calendario", name: "Calendario", icon: "calendar", empty: "No tienes actividades programadas" },
  { id: "dashboard", name: "Dashboard", icon: "chart", empty: "Aún no hay actividad" },
];
const tools: Section[] = [
  { id: "rutinas", name: "Rutinas", icon: "repeat", empty: "Aún no tienes rutinas" },
  { id: "etiquetas", name: "Etiquetas", icon: "tag", empty: "Aún no tienes etiquetas" },
  { id: "archivados", name: "Archivados", icon: "archive", empty: "No hay proyectos ni tareas archivados" },
];
const notifications: Section = {
  id: "notificaciones", name: "Notificaciones", icon: "bell", empty: "No tienes avisos pendientes",
};

export function projectSection(project: Project): Section {
  return { id: "proyecto-" + project.id, name: project.name, icon: project.icon, color: colors[project.color], empty: "Este proyecto aún no tiene tareas" };
}

export function currentSection(id: string, projects: Project[]) {
  return [...views, ...tools, notifications, ...projects.map(projectSection)]
    .find((section) => section.id === id) ?? views[0];
}

type Props = {
  active: string;
  projects: Project[];
  ready: boolean;
  openForm: () => void;
  closeMenu?: () => void;
};

export function Navigation({ active, projects, ready, openForm, closeMenu }: Props) {
  function item({ id, name, icon, color }: Section) {
    return (
      <a href={`#${id}`} key={id} aria-current={id === active ? "page" : undefined} onClick={closeMenu}>
        {color ? <span style={{ color }}><Icon name={icon} /></span> : <Icon name={icon} />}<span>{name}</span>
      </a>
    );
  }

  return (
    <>
      <div className="rail-brand">
        <Image src="/icon.svg" width={33} height={33} alt="" />FocusSuite
        {closeMenu && <button className="square" aria-label="Cerrar menú" onClick={closeMenu}><Icon name="close" /></button>}
      </div>
      <nav className="rail-links" aria-label="Navegación principal">
        {views.map(item)}
        <h2>Organización</h2>
        {tools.map(item)}
        <h2>Mis proyectos</h2>
        {projects.map(projectSection).map(item)}
        <button disabled={!ready} onClick={() => { closeMenu?.(); openForm(); }}>
          <Icon name="plus" />Nuevo proyecto
        </button>
      </nav>
    </>
  );
}
