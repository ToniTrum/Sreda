import { useState } from "react";
import { Action } from "../../../shared/Remote";
import { prepare, type Material } from "../../../shared/library";
import { importText } from "../../../shared/api/platform";
import { list } from "../../../shared/localLibrary";

function publish(material: Material) {
  return importText({ ...material, blocks: material.blocks.map(b => ({ ...b, approved: true })) });
}

export function LibraryPage() {
  const [draft, setDraft] = useState<Material>();
  const [legacy] = useState(() => { try { return list(); } catch { return []; } });
  const [message, setMessage] = useState("");
  return <section className="box">
    <h2>Добавить учебный материал</h2>
    <p>Разделите блоки пустыми строками. После публикации они будут доступны в заданиях и маршрутах.</p>
    <form onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      try { setDraft(prepare(String(fields.get("title")), String(fields.get("source")))); setMessage(""); }
      catch (error) { setMessage((error as Error).message); }
    }}>
      <label>Название<input className="input" name="title" required /></label>
      <label>Текст материала<textarea className="input" name="source" required rows={8} /></label>
      <button className="secondary">Подготовить блоки</button>
    </form>
    {message && <p role="status">{message}</p>}
    {draft && <Action key={draft.id} label="Утвердить и опубликовать" save={async () => {
      await publish(draft); setDraft(undefined); window.location.reload();
    }}>{draft.blocks.map((b,i) => <label key={b.id}>Блок {i+1}
      <textarea className="input" value={b.text} required onChange={event => setDraft({
        ...draft, blocks: draft.blocks.map(item => item.id === b.id ? {...item, text:event.target.value} : item)
      })} /></label>)}</Action>}
    {legacy.map(m => <details key={m.id}><summary>Прежний локальный материал · {m.title}</summary>
      <Action label="Перенести текст и блоки в базу" save={async () => { await publish(m); window.location.reload(); }}>
        <p>Будут опубликованы все блоки этого материала.</p>
      </Action></details>)}
  </section>;
}
