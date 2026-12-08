import { useState } from "react";
import Markdown from "react-markdown";
import { Remote } from "../../../shared/Remote";
import { request } from "../../../shared/api/client";
import { materials } from "../../../shared/api/platform";
import { Feedback } from "../../../shared/ui";

type Source = { id: string | number; title: string };
type Choice = { id: string; text: string };
type Task = {
  id: string; task_type: "case" | "single_choice" | "sequence"; question: string;
  competency_id: string; criteria: string[]; reference_answer: Record<string, unknown>;
  payload: { options?: Choice[]; items?: Choice[]; suppliers?: { id: string; name: string }[]; hint?: string };
};
type Draft = {
  id: string; title: string; module_title: string; theory_markdown: string;
  block_type: string; source_section?: string | null; tasks: Task[];
};
type Preview = { material_id: Source["id"]; blocks: Draft[]; used_llm: boolean };

function prepareTask(task: Task): Task {
  const { payload } = task;
  if (task.task_type === "case" && !payload.suppliers?.length && payload.options?.length) {
    return { ...task, payload: { ...payload, suppliers: payload.options.map(o => ({ id: o.id, name: o.text })) } };
  }
  if (task.task_type === "sequence" && !payload.items?.length && payload.options?.length) {
    return { ...task, payload: { ...payload, items: payload.options } };
  }
  return task;
}

function canSubmit(task: Task) {
  if (task.task_type === "case") return true;
  const sequence = task.task_type === "sequence";
  const choices = sequence ? task.payload.items : task.payload.options;
  if (!choices?.length || choices.some(option => !option.id || !option.text)) return false;
  const ids = new Set(choices.map(option => option.id));
  if (ids.size !== choices.length) return false;
  // Closed answers are compared to the full reference object on the server.
  if (Object.keys(task.reference_answer).length !== 1) return false;
  if (!sequence) return ids.has(String(task.reference_answer.selected)) && typeof task.reference_answer.selected === "string";
  const order = task.reference_answer.order;
  return Array.isArray(order) && order.length === ids.size &&
    new Set(order).size === ids.size && order.every(id => ids.has(id));
}

function GeneratorForm({ initial, changed }: { initial: Source[]; changed: () => void }) {
  const [sources, setSources] = useState(initial);
  const [source, select] = useState<Source | undefined>(initial[0]);
  const [count, setCount] = useState(3);
  const [preview, setPreview] = useState<Preview>();
  const [busy, wait] = useState("");
  const [error, fail] = useState("");
  const [notice, notify] = useState("");
  const [publishing, lockDraft] = useState(false);
  async function run(label: string, operation: () => Promise<void>) {
    wait(label);
    fail("");
    notify("");
    try { await operation(); }
    catch (e) { fail(e instanceof Error ? e.message : "Ошибка запроса."); }
    finally { wait(""); }
  }
  async function generate() {
    if (!source) return;
    const result = await request<Preview>("ai/generate-blocks", {
      method: "POST", json: { material_id: source.id, max_blocks: count, save_to_db: false },
    });
    setPreview({ ...result, blocks: result.blocks.map(b => ({
      ...b, id: crypto.randomUUID(), tasks: b.tasks.map(t => ({ ...prepareTask(t), id: crypto.randomUUID() })),
    })) });
  }
  async function publish() {
    if (!preview) return;
    // Keep the reviewed IDs stable across retries, including a lost POST response.
    lockDraft(true);
    const existing = await request<{ id: string }[]>("blocks");
    for (const { tasks, ...block } of preview.blocks) {
      let savedTasks: { id: string }[] = [];
      if (existing.some(b => b.id === block.id)) {
        const saved = await request<{ tasks: { id: string }[] }>("blocks/" + block.id);
        savedTasks = saved.tasks;
      } else {
        await request("blocks", { method: "POST", json: { ...block, source_material_id: preview.material_id } });
      }
      for (const task of tasks) {
        if (!savedTasks.some(t => t.id === task.id)) {
          await request("tasks", { method: "POST", json: { ...task, block_id: block.id } });
        }
      }
    }
    changed();
    setPreview(undefined);
    lockDraft(false);
    notify("Блоки и задания опубликованы.");
  }
  function edit(id: string, patch: Partial<Pick<Draft, "title" | "theory_markdown">>) {
    if (preview) setPreview({ ...preview, blocks: preview.blocks.map(b => b.id === id ? { ...b, ...patch } : b) });
  }
  return <>
    {!preview && <>
      <label>Исходный материал<select className="input" disabled={!!busy} value={source?.id ?? ""}
        onChange={e => select(sources.find(m => String(m.id) === e.target.value))}>
        {!sources.length && <option value="">Загрузите документ</option>}
        {sources.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
      </select></label>
      <label>Загрузить документ (.pdf, .txt, .md)<input type="file" className="input" disabled={!!busy}
        accept=".pdf,.txt,.md" onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void run("Загружаем документ…", async () => {
            const form = new FormData();
            form.append("file", file);
            const material = await request<Source>("materials/upload", { method: "POST", form });
            setSources(rows => [...rows, material]);
            select(material);
            changed();
          });
        }} /></label>
      <label>Количество блоков<select className="input" disabled={!!busy} value={count} onChange={e => setCount(Number(e.target.value))}>
        {[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}
      </select></label>
      <button className="primary" disabled={!!busy || !source}
        onClick={() => run("ИИ анализирует материал и формирует уроки…", generate)}>Создать черновик</button>
    </>}
    {preview && <>
      <h3>Предпросмотр</h3><span className="pill">{preview.used_llm ? "Сгенерировано ИИ" : "Резервная генерация"}</span>
      {!preview.blocks.length && <p>В черновике нет блоков.</p>}
      {preview.blocks.map(b => <article className="box" key={b.id}>
        <label>Название блока<input className="input" value={b.title} disabled={publishing}
          onChange={e => edit(b.id, { title: e.target.value })} /></label>
        <label>Теория (Markdown)<textarea className="input" rows={6} disabled={publishing}
          value={b.theory_markdown} onChange={e => edit(b.id, { theory_markdown: e.target.value })} /></label>
        <div className="bodytext"><Markdown>{b.theory_markdown}</Markdown></div>
        {b.tasks.map(t => <div key={t.id}>
          <h3>{t.question}</h3>
          {!canSubmit(t) && <Feedback tone="error">Варианты задания и эталон не согласованы. Удалите блок или создайте новый черновик.</Feedback>}
          {t.payload.hint && <p>{t.payload.hint}</p>}
          <ul>{(t.payload.suppliers?.map(o => o.name) ?? (t.payload.items ?? t.payload.options ?? []).map(o => o.text))
            .map((label, i) => <li key={i}>{label}</li>)}</ul>
          <p>Критерии · {t.criteria.join(" · ") || "Не указаны"}</p>
          <details><summary>Эталон ответа</summary><pre>{JSON.stringify(t.reference_answer, null, 2)}</pre></details>
        </div>)}
        <button className="secondary" disabled={publishing}
          onClick={() => setPreview({ ...preview, blocks: preview.blocks.filter(item => item.id !== b.id) })}>Удалить из черновика</button>
      </article>)}
      <div className="actions">
        <button className="primary" disabled={!!busy || !preview.blocks.length || preview.blocks.some(b => !b.title.trim() || b.tasks.some(t => !canSubmit(t)))}
          onClick={() => run("Публикуем блоки и задания…", publish)}>Сохранить и опубликовать</button>
        {!publishing && <button className="secondary" onClick={() => {setPreview(undefined); fail("");}}>Вернуться к материалам</button>}
      </div>
    </>}
    {busy && <Feedback tone="loading">{busy}</Feedback>}
    {error && <Feedback tone="error">{error}</Feedback>}
    {notice && <Feedback tone="success">{notice}</Feedback>}
  </>;
}

export function Generator({ changed }: { changed: () => void }) {
  const [open, show] = useState(false);
  const [opened, markOpened] = useState(false);
  return <section className="box">
    <button className="secondary" aria-expanded={open} onClick={() => { markOpened(true); show(!open); }}>Сгенерировать учебные блоки с ИИ</button>
    <div hidden={!open}>{opened && <Remote load={materials}>{rows => <GeneratorForm initial={rows} changed={changed} />}</Remote>}</div>
  </section>;
}
