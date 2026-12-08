import Markdown from "react-markdown";
import { request } from "../../../shared/api/client";
import type { MediaItem } from "../../../shared/library";
import { useRef, useState } from "react";
import { Generator } from "./Generator";
import { blocks } from "../../../shared/api/practice";
import { materials } from "../../../shared/api/platform";
import { Action, Remote } from "../../../shared/Remote";
import { prepare, type Material } from "../../../shared/library";
import { importText } from "../../../shared/api/platform";
import { list } from "../../../shared/localLibrary";

const mediaFormats = ".jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov";

function publish(material: Material) {
  return importText({ ...material, blocks: material.blocks.map(b => ({ ...b, approved: true })) });
}

export function LibraryPage() {
  const uploads = useRef(new WeakMap<File, MediaItem>());
  const [files, setFiles] = useState<File[]>([]);
  const [draft, setDraft] = useState<Material>();
  const [legacy] = useState(() => { try { return list(); } catch { return []; } });
  const [message, setMessage] = useState("");
  const [revision, refresh] = useState(0);
  return <>
    <section className="box"><h2>Данные сервера</h2>
      <Remote key={revision} load={() => Promise.all([materials(), blocks()])}>{([sources, lessons]) => <>
        {sources.map(m => <details key={m.id}><summary>{m.title}</summary><div className="bodytext"><Markdown>{m.raw_text}</Markdown></div></details>)}
        <h3>Опубликованные блоки</h3>
        {lessons.length ? lessons.map(b => <details key={b.id}><summary>{b.title}</summary>
          <div className="bodytext"><Markdown>{b.theory_markdown}</Markdown></div></details>) : <p>Пока нет блоков.</p>}
      </>}</Remote>
    </section>
    <Generator changed={() => refresh(v => v + 1)} />
    <section className="box">
    <h2>Добавить учебный материал</h2>
    <p>Разделите текст на блоки пустыми строками. Выбранные здесь файлы появятся в первом блоке.</p>
    <form onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const title = String(fields.get("title"));
      const source = String(fields.get("source"));
      try { setDraft(prepare(title, files.length && !source.trim() ? title : source)); setMessage(""); }
      catch (error) { setMessage((error as Error).message); }
    }}>
      <label>Название<input className="input" name="title" required /></label>
      <label>Изображения и видео<input className="input" type="file" multiple accept={mediaFormats}
        onChange={event => setFiles(Array.from(event.currentTarget.files ?? []))} /></label>
      <label>Текст материала<textarea className="input" name="source" required={!files.length} rows={8} /></label>
      <button className="secondary">Подготовить блоки</button>
    </form>
    {message && <p role="status">{message}</p>}
    {draft && <Action key={draft.id} label="Утвердить и опубликовать" save={async fields => {
      const blocks = [];
      for (const block of draft.blocks) {
        const media_items: MediaItem[] = [];
        const attachments = block.id === draft.blocks[0].id ? files : fields.getAll(block.id);
        for (const file of attachments) {
          if (!(file instanceof File) || !file.name) continue;
          let item = uploads.current.get(file);
          if (!item) {
            const form = new FormData();
            form.append("file", file);
            item = await request<MediaItem>("media/upload", { method: "POST", form });
            uploads.current.set(file, item);
          }
          media_items.push(item);
        }
        blocks.push({ ...block, media_items });
      }
      await publish({ ...draft, blocks }); setDraft(undefined); window.location.reload();
    }}>{draft.blocks.map((b,i) => <div key={b.id}><label>Блок {i+1}
      <textarea className="input" value={b.text} required onChange={event => setDraft({
        ...draft, blocks: draft.blocks.map(item => item.id === b.id ? {...item, text:event.target.value} : item)
      })} /></label>
      {i === 0 ? files.length > 0 && <ul>{files.map((file, index) => <li key={index}>{file.name}</li>)}</ul> :
        <label>Изображения и видео для блока {i+1}<input type="file" name={b.id} multiple accept={mediaFormats} /></label>}
    </div>)}</Action>}
    {legacy.map(m => <details key={m.id}><summary>Прежний локальный материал · {m.title}</summary>
      <Action label="Перенести текст и блоки в базу" save={async () => { await publish(m); window.location.reload(); }}>
        <p>Будут опубликованы все блоки этого материала.</p>
      </Action></details>)}
  </section></>;
}
