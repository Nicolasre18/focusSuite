"use client";

import { useState } from "react";

const stages = ["Pendiente", "En curso", "Hecha"] as const;

type Stage = (typeof stages)[number];

function StateIcon({ stage }: { stage: Stage }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="10" cy="10" r="8" strokeDasharray={stage === "Pendiente" ? "3 2" : undefined} />
      {stage === "En curso" && <path d="M10 4.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" stroke="none" />}
      {stage === "Hecha" && <path d="m6 10 3 3 5-6" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export default function TaskPreview() {
  const [stage, setStage] = useState<Stage>("Pendiente");

  return (
    <main className="preview grid items-center">
      <section className="intro">
        <h1>Tus tareas,<br /><em>en foco.</em></h1>
        <p>De la primera idea a la tarea hecha. Elige un estado para ver cómo avanza esta tarjeta.</p>
        <div className="controls flex" role="group" aria-label="Estado del ejemplo">
          {stages.map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={stage === label}
              onClick={() => setStage(label)}
              className="inline-flex items-center justify-center gap-2"
            >
              <StateIcon stage={label} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <figure className="example" data-stage={stage}>
        <div className="stack">
          <article className="task">
            <div className="folder flex items-center gap-2">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M3 6a2 2 0 0 1 2-2h5l2.5 3H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>
              </svg>
              Revista Forma
            </div>
            <h2>Diseñar la portada</h2>
            <p>Elegir la tipografía y ajustar la composición del primer número.</p>
            <div className="card-footer flex items-center justify-between">
              <span className="status inline-flex items-center gap-2" role="status">
                <StateIcon stage={stage} />{stage}
              </span>
              <span className="priority flex items-center gap-2">
                <span className="bars" aria-hidden="true" />
                Prioridad alta
              </span>
            </div>
          </article>
        </div>
        <figcaption>Tarjeta de ejemplo · Los cambios no se guardan</figcaption>
      </figure>
    </main>
  );
}
