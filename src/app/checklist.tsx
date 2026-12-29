import type { Save } from "@/lib/local-workspace";
import { useEffect, useRef, useState } from "react";
import { InvalidChange, progress, type Task, type StepAction } from "@/lib/domain/workspace";
import { Icon } from "./icons";

export function Progress({ task }: { task: Task }) {
  const { done, total, percent } = progress(task.checklist);
  return (
    <span className="step-count">
      <Icon name="steps" size={17} />
      {total ? <>{done}/{total} · {percent} %<progress max={total} value={done} aria-label="Progreso" /></> : "Subtareas"}
    </span>
  );
}

export function Checklist({ task, close, save }: {
  task: Task; close: () => void; save: Save;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const steps = task.checklist ?? [];
  const { total } = progress(steps);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (confirm) dialog.current?.querySelector<HTMLButtonElement>(".keep")?.focus();
  }, [confirm]);

  async function commit(action?: StepAction) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (!action) {
        await save({ type: "move", id: task.id, at: new Date().toISOString(), status: "Hecha", fromChecklist: true });
        dialog.current?.close();
        return;
      }
      const result = await save({ type: "step", id: task.id, action });
      if (result.askToComplete) setConfirm(true);
      if (action.type === "add" || action.type === "edit" || (action.type === "remove" && action.stepId === editing)) {
        setText("");
        setEditing("");
        requestAnimationFrame(() => input.current?.focus());
      }
    } catch (cause) {
      setError(cause instanceof InvalidChange ? cause.message : "No se guardó el cambio. Vuelve a intentarlo.");
    } finally { setBusy(false); }
  }

  return (
    <dialog ref={dialog} className="popup editor checklist" onClose={close}
      onCancel={(event) => { if (busy) event.preventDefault(); }} aria-labelledby="steps-title">
      <div className="steps-heading">
        <h2 id="steps-title">{confirm ? "¿Marcar la tarea como hecha?" : "Subtareas"}</h2>
        <button className="square" aria-label="Cerrar" disabled={busy} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
      </div>
      <p>{task.title}</p>
      {total > 0 && <Progress task={task} />}
      {error && <p role="alert">{error}</p>}
      {confirm ? (
        <div className="actions">
          <button className="keep" disabled={busy} onClick={() => dialog.current?.close()}>Mantener estado</button>
          <button className="primary" disabled={busy} onClick={() => commit()}>Marcar como hecha</button>
        </div>
      ) : (
        <fieldset disabled={busy}>
          <ul>
            {steps.map((step) => (
              <li key={step.id}>
                <label><input type="checkbox" checked={step.done}
                  onChange={(event) => commit({ type: "check", stepId: step.id, done: event.target.checked })} />
                  <span>{step.text}</span></label>
                <button className="square" aria-label={"Editar subtarea " + step.text}
                  onClick={() => { setEditing(step.id); setText(step.text); input.current?.focus(); }}><Icon name="edit" size={17} /></button>
                <button className="square" aria-label={"Eliminar subtarea " + step.text}
                  onClick={() => commit({ type: "remove", stepId: step.id })}><Icon name="close" size={18} /></button>
              </li>
            ))}
          </ul>
          <form onSubmit={(event) => {
            event.preventDefault();
            void commit(editing ? { type: "edit", stepId: editing, text } : { type: "add", stepId: crypto.randomUUID(), text });
          }}>
            <input ref={input} aria-label="Texto de la subtarea" placeholder="Añade un paso…" required
              value={text} onChange={(event) => setText(event.target.value)} />
            <button className="primary">{editing ? "Guardar" : "Añadir"}</button>
            {editing && <button type="button" className="square" aria-label="Cancelar edición"
              onClick={() => { setEditing(""); setText(""); }}><Icon name="close" /></button>}
          </form>
        </fieldset>
      )}
    </dialog>
  );
}
