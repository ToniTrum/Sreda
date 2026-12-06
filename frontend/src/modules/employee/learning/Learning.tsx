import { ExamForm } from "./ExamForm";
import { Icon } from "../../../shared/ui";
import { BlockMedia } from "../../../shared/BlockMedia";
import Markdown from "react-markdown";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import {
  getBlock,
  completeBlock,
  submitTask,
  track,
} from "../../../shared/api/employeeWorkspace";
import type { Block, Task } from "../../../shared/types";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Learning({ blockId }: { blockId?: string }) {
  const { user, roadmap, refresh } = useApp();
  const [block, setBlock] = useState<Block | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setBlock(null);
    setError("");
    if (!blockId) return;
    let active = true;
    function reload() {
      getBlock(blockId!)
        .then(data => { if (active) { setBlock(data); setError(""); } })
        .catch(error => { if (active) setError(error.message); });
    }
    reload();
    window.addEventListener("focus", reload);
    return () => { active = false; window.removeEventListener("focus", reload); };
  }, [blockId]);
  if (!blockId)
    return (
      <>
        <Heading
          title="Мой путь"
          subtitle="Модули в порядке, заданном твоим маршрутом."
        />
        <div className="sec-head">
          <span className="small">
            {roadmap.completed_steps} из {roadmap.total_steps} завершено
          </span>
          <span className="pill">{roadmap.progress_percent}%</span>
        </div>
        {roadmap.steps.length ? (
          <div className="modulegrid">
            {roadmap.steps.map((s, i) => (
              <button
                key={s.step_id}
                className={
                  "box module " +
                  (s.status === "available"
                    ? "lav"
                    : s.status === "completed"
                      ? "mint"
                      : "")
                }
                onClick={() => navigate("lesson", s.block_id)}
              >
                <span className="inline between">
                  <span className="stamp">{i + 1}</span>
                  <span className="pill">
                    {s.status === "completed"
                      ? "Завершено"
                      : s.status === "locked"
                        ? "Откроется позже"
                        : "Доступно"}
                  </span>
                </span>
                <span>
                  <strong>{s.module_title}</strong>
                  <small>{s.block_title}</small>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <Empty>Для этой должности маршрут пока не назначен.</Empty>
        )}
      </>
    );
  const step = roadmap.steps.find((s) => s.block_id === blockId);
  if (!step) return <Empty>Этого блока нет в твоём маршруте.</Empty>;
  if (step.status === "locked")
    return (
      <>
        <Heading title="Модуль пока закрыт" />
        <Card>
          Заверши предыдущий обязательный шаг.
          <div className="actions">
            <button className="primary" onClick={() => navigate("path")}>
              К маршруту
            </button>
          </div>
        </Card>
      </>
    );
  if (!block) return <div className="box">{error || "Загружаем модуль…"}</div>;
  return (
    <>
      <button className="back" onClick={() => navigate("path")}>
        ← Мой путь
      </button>
      <Heading title={block.module_title} subtitle={block.title} />
      <div className="frame stack">
        <Card className="mint">
          <span className="tag"><Icon name="book" /> Учебный блок</span>
          <div className="bodytext"><Markdown>{block.theory_markdown}</Markdown><BlockMedia items={block.media_items} /></div>
          {block.source_section && (
            <p className="small">Источник: {block.source_section}</p>
          )}
        </Card>
        {block.tasks.map(task => task.task_type === "oral_exam" ? <ExamForm key={user.id + "/" + task.id} task={task} /> : <TaskForm key={user.id + "/" + task.id} task={task} />)}
        {!block.tasks.length && (step.status === "completed" ? <p>Блок пройден.</p> :
          <button className="primary" onClick={async () => {
            try { await completeBlock(block.id, user.id); await refresh(); }
            catch (e) { setError((e as Error).message); }
          }}>Завершить изучение</button>)}
        {error && <Empty>{error}</Empty>}
      </div>
    </>
  );
}

function TaskForm({ task }: { task: Task }) {
  const { user, refresh } = useApp();
  const [answer, setAnswer] = useState("");
  const [order, setOrder] = useState<string[]>(() => ((task.payload.items || []) as { id: string }[]).map(item => item.id));
  const [text, setText] = useState("");
  const [dragged,setDragged] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const needsText = task.task_type === "text" || task.task_type === "oral_exam";
  const options = (task?.payload.options || []) as {
    id: string;
    text: string;
  }[];
  const items = (task?.payload.items || []) as { id: string; text: string }[];
  const suppliers = (task?.payload.suppliers || []) as {
    id: string;
    name: string;
    price: number;
    days: number;
    cert: boolean;
    coating: string;
  }[];
  async function submit() {

    setBusy(true);
    setError("");
    try {
      const userAnswer =
        task.task_type === "sequence"
          ? { order }
          : task.task_type === "case"
            ? { selected: answer, text }
            : needsText ? { text: text.trim() } : { selected: answer };
      const data = await submitTask(task.id, user.id, userAnswer);
      setResult(data);
      void track(user.id, "task_submitted", { task_id: task.id });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const feedback = result?.ai_feedback as Record<string, unknown> | undefined;
  return (
  <Card title={task.question}>
    {(task.task_type === "single_choice" || (task.task_type === "case" && options.length > 0)) && (
      <div className="space">
        {options.map((o) => (
          <label className="choice" key={o.id}>
            <input
              type="radio"
              name={task.id}
              checked={answer === o.id}
              onChange={() => setAnswer(o.id)}
            />
            {o.text}
          </label>
        ))}
      </div>
    )}
    {task.task_type === "sequence" && (
      <div className="space"><p className="small">Расставьте шаги по порядку: перетащите их или используйте стрелки.</p>
        {order.map((id, i) => (
          <div className="row" key={id} draggable={!busy} onDragStart={()=>setDragged(id)} onDragOver={e=>e.preventDefault()} onDragEnd={()=>setDragged(null)} onDrop={e=>{e.preventDefault();if(busy || !dragged || dragged===id)return;setOrder(old=>{const next=old.filter(x=>x!==dragged);next.splice(next.indexOf(id),0,dragged);return next;});setDragged(null);}}>
            <b>
              {i + 1}. {items.find((x) => x.id === id)?.text}
            </b>
            <span className="end">
              <button
                className="quiet"
                disabled={busy || !i}
                onClick={() =>
                  setOrder((a) => {
                    const b = [...a];
                    [b[i - 1], b[i]] = [b[i], b[i - 1]];
                    return b;
                  })
                }
              >
                ↑
              </button>
              <button
                className="quiet"
                disabled={busy || i === order.length - 1}
                onClick={() =>
                  setOrder((a) => {
                    const b = [...a];
                    [b[i + 1], b[i]] = [b[i], b[i + 1]];
                    return b;
                  })
                }
              >
                ↓
              </button>
            </span>
          </div>
        ))}
      </div>
    )}
    {task.task_type === "case" && (
      <>
        {typeof task.payload.hint === "string" && <p>{task.payload.hint}</p>}
        <div className="suppliers space">
          {suppliers.map((s) => (
            <label className="choice" key={s.id}>
              <input
                type="radio"
                name={task.id}
                checked={answer === s.id}
                onChange={() => setAnswer(s.id)}
              />
              <b>{s.name}</b>
              <span className="spec">
                {[s.price != null && s.price.toLocaleString("ru-RU") + " ₽", s.days != null && s.days + " дн."].filter(Boolean).join(" · ")}
              </span>
              <span className="spec">
                {[s.cert != null && ("Сертификат: " + (s.cert ? "есть" : "нет")), s.coating].filter(Boolean).join(" · ")}
              </span>
            </label>
          ))}
        </div>
        <label className="word">
          Обоснование
          <textarea
            className="input"
            rows={4}
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Объясни свой выбор"
          />
        </label>
      </>
    )}
    {needsText && (
      <label className="word">Твой ответ
        <textarea className="input" required maxLength={8000} rows={5} value={text} onChange={e => setText(e.target.value)} />
      </label>
    )}
    <div className="actions">
      <button
        className="primary"
        disabled={busy || (needsText ? !text.trim() : task.task_type === "case" ? !text.trim() || ((suppliers.length > 0 || options.length > 0) && !answer) : task.task_type !== "sequence" && !answer)}
        onClick={submit}
      >
        {busy ? "Проверяем…" : "Отправить ответ"}
      </button>
    </div>
    {error && <Empty>{error}</Empty>}
    {result && (
      <div className="hint" role="status">
        <b>{result.passed ? "Ответ принят" : "Проверь ответ"}</b>
        <p>
          {String(
            (result.ai_feedback as Record<string, unknown>)?.summary ||
              "Результат сохранён.",
          )}
        </p>
        {Array.isArray(feedback?.mistakes) && feedback.mistakes.length > 0 && (
          <ul>{feedback.mistakes.map((reason, i) => <li key={i}>{String(reason)}</li>)}</ul>
        )}
        <p className="small">Баллы: {String(result.score)}</p>
      </div>
    )}
  </Card>
  );
}
