import Image from "next/image";
import Link from "next/link";
import TaskPreview from "../task-preview";

export default function Demo() {
  return (
    <div className="shell">
      <header className="flex items-center justify-between">
        <div className="brand flex items-center gap-2.5">
          <Image src="/icon.svg" width={38} height={38} alt="" />
          FocusSuite
        </div>
        <Link className="preview-label" href="/">← Volver a Mi día</Link>
      </header>
      <TaskPreview />
    </div>
  );
}
