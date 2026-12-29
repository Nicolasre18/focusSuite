import type { Save } from "@/lib/local-workspace";
import { useState } from "react";
import { colors, InvalidChange, type Label } from "@/lib/domain/workspace";
import { ColorChoices } from "./project-dialog";
import { Icon } from "./icons";

export function LabelChip({ label }: { label: Label }) {
  return <span className="label-chip" style={{ color: colors[label.color] }}>{label.name}</span>;
}

export function Labels({ labels, save }: { labels: Label[]; save: Save }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="labels-page">
      <form className="editor" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        setBusy(true);
        setError("");
        try {
          await save({ type: "label", name: String(data.get("name")), color: data.get("color") as Label["color"] });
          form.reset();
        } catch (cause) {
          setError(cause instanceof InvalidChange ? cause.message : "No se guardó la etiqueta. Vuelve a intentarlo.");
        } finally { setBusy(false); }
      }}>
        <fieldset disabled={busy}>
          <label htmlFor="label-name">Nombre de la etiqueta</label>
          <input id="label-name" name="name" required placeholder="Ej. Lectura" />
          <ColorChoices />
          {error && <p role="alert">{error}</p>}
          <button className="primary"><Icon name="plus" />Crear etiqueta</button>
        </fieldset>
      </form>
      <section>
        <h2>Mis etiquetas</h2>
        <p>Al crear o editar una tarea puedes elegir varias etiquetas de este espacio.</p>
        <ul aria-live="polite">{labels.map((label) => <li key={label.id}><LabelChip label={label} /></li>)}</ul>
      </section>
    </div>
  );
}
