import type { ReactNode } from "react";
import type { Project, Task } from "@/lib/domain/workspace";
import { civil } from "@/lib/domain/planning";

export type AgendaProps = {
  today: string; projects: Project[]; tasks: Task[]; filtered: boolean;
  card: (task: Task) => ReactNode;
};

const dateTitle = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function Agenda({ rows, card, filtered, empty }: Pick<AgendaProps, "card" | "filtered"> & {
  rows: { date: string; rows: Task[] }[]; empty: string;
}) {
  if (!rows.length) return <p className="board-empty" role="status">
    {filtered ? "No hay coincidencias con estos filtros." : empty}
  </p>;
  return (
    <div className="agenda">
      {rows.map(({ date, rows: tasks }) => {
        const heading = dateTitle.format(civil(date));
        return (
          <section key={date} aria-label={heading}>
            <h2><time dateTime={date}>{heading}</time><span>{tasks.length}</span></h2>
            <ul className="compact-list">{tasks.map(card)}</ul>
          </section>
        );
      })}
    </div>
  );
}
