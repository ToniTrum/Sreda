import { Penguin } from "./Penguin";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import {
  createSupport,
  getSupport,
  getMaterials,
} from "../../../shared/api/employeeWorkspace";
import { Card } from "../../../shared/ui";
export default function Companion({ close }: { close: () => void }) {
  const { user } = useApp();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [tickets, setTickets] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    getSupport(user.id)
      .then(setTickets)
      .catch(() => {});
  }, [user.id]);
  async function ask() {
    if (!question.trim()) return;
    setBusy(true);
    try {
      const materials = await getMaterials();
      const q = question.toLowerCase();
      const found = materials
        .flatMap((m) => m.sections.map((s) => ({ ...s, material: m.title })))
        .find(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.text
              .toLowerCase()
              .split(/[^\p{L}\p{N}]+/u)
              .some((w) => w.length > 5 && q.includes(w)),
        );
      setAnswer(
        found
          ? `${found.text}\nИсточник: ${found.material}, ${found.title}`
          : "В базе знаний нет точного ответа. Отправь вопрос куратору.",
      );
    } catch (e) {
      setAnswer((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (!question.trim()) return;
    setBusy(true);
    try {
      await createSupport(user.id, question);
      setAnswer("Вопрос отправлен куратору.");
      setQuestion("");
      setTickets(await getSupport(user.id));
    } catch (e) {
      setAnswer((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Помощь Пига"
      >
        <header className="dhead">
          <h2>Помощь Пига</h2>
          <button className="iconbutton" onClick={close} aria-label="Закрыть">
            ×
          </button>
        </header>
        <div className="dbody">
          <div className="inline">
            <span className="penguin-portrait"><Penguin pose={busy ? "think" : answer ? "happy" : "help"} /></span>
            <div>
              <b>Пиг</b>
              <p className="small">Поиск по базе знаний и связь с куратором</p>
            </div>
          </div>
          <label className="word">
            Твой вопрос
            <textarea
              className="input"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Например: кто согласует закупку?"
            />
          </label>
          <div className="actions">
            <button
              className="primary"
              disabled={busy || !question.trim()}
              onClick={ask}
            >
              Найти ответ
            </button>
            <button
              className="secondary"
              disabled={busy || !question.trim()}
              onClick={send}
            >
              Спросить куратора
            </button>
          </div>
          {answer && (
            <Card title="Ответ">
              <p className="preline">{answer}</p>
            </Card>
          )}
          {tickets.length > 0 && (
            <Card title="Мои вопросы">
              {tickets.map((t, i) => (
                <div className="row" key={String(t.id || i)}>
                  <span>
                    <b>{String(t.question)}</b>
                    <small>{String(t.status || "Отправлено")}</small>
                    {Boolean(t.answer) && <p>Ответ куратора · {String(t.answer)}</p>}
                  </span>
                </div>
              ))}
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
