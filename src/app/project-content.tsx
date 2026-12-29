import { colors, type Project, type Task, type WorkspaceData } from "@/lib/domain/workspace";
import { Icon } from "./icons";
import type { Editor } from "./project-dialog";

type Open = (editor: Editor) => void;

export function ProjectMark({ project }: { project: Project }) {
  return <span className="project-mark" style={{ color: colors[project.color] }}><Icon name={project.icon} size={29} /></span>;
}

export function ProjectActions({ project, open }: { project: Project; open: Open }) {
  return (
    <div className="project-actions">
      <button className="neutral" onClick={() => open({ kind: "project", project })}>
        <Icon name="edit" size={17} />Editar proyecto
      </button>
      <button className="square" aria-label="Archivar proyecto" title="Archivar proyecto"
        onClick={() => open({ kind: "archive", project })}><Icon name="archive" /></button>
    </div>
  );
}

export function Archive({ data, open }: { data: WorkspaceData; open: Open }) {
  const projects = data.projects.filter((project) => project.archived);
  const groups = data.projects.filter((project) => !project.archived).map((project) => ({
    project, tasks: data.tasks.filter((task) => task.projectId === project.id && task.archived),
  })).filter((group) => group.tasks.length);

  if (!projects.length && !groups.length) return (
    <div className="empty">
      <div className="paper-stack" aria-hidden="true"><span><Icon name="archive" size={29} /></span></div>
      <h2>El archivo está vacío</h2>
      <p>Aquí podrás recuperar proyectos y tareas sin perder sus datos.</p>
    </div>
  );

  function row(project: Project, task?: Task) {
    const name = task?.title ?? project.name;
    return (
      <li className="record restore-row" key={task?.id ?? project.id}>
        <ProjectMark project={project} />
        <div><strong>{name}</strong><small>{task?.status ?? "Proyecto con sus tareas"}</small></div>
        <button className="neutral" aria-label={"Restaurar " + (task ? "tarea " : "proyecto ") + name}
          onClick={() => open({ kind: "archive", project, task })}>
          <Icon name="restore" size={17} />Restaurar
        </button>
      </li>
    );
  }
  return (
    <>
      {projects.length > 0 && <section>
        <h2 className="tasks-heading">Proyectos archivados</h2>
        <ul className="records">{projects.map((project) => row(project))}</ul>
      </section>}
      {groups.map(({ project, tasks }) => (
        <section key={project.id}>
          <h2 className="tasks-heading">Tareas de {project.name}</h2>
          <ul className="records">{tasks.map((task) => row(project, task))}</ul>
        </section>
      ))}
    </>
  );
}
