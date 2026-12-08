import { Penguin } from "./Penguin";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { createSupport, getSupport } from "../../../shared/api/employeeWorkspace";
import { request } from "../../../shared/api/client";
import { Card } from "../../../shared/ui";
export default function Companion({ close, blockId }: { close: () => void; blockId?: string }) {
  const { user } = useApp();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [quiz, setQuiz] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [tickets, setTickets] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    getSupport(user.id)
      .then(setTickets)
      .catch(() => {});
  }, [user.id]);
  async function ask(startQuiz = false) {
    const input = question.trim();
    if (busy || (!startQuiz && !input)) return;
    let message = input;
    if (startQuiz) {
      message = "Задай один проверочный вопрос по теме текущего урока. Не раскрывай ответ.";
    } else if (quiz) {
      message = [
        "Прокомментируй последний ответ сотрудника по теме текущего урока. При необходимости задай один следующий вопрос без подсказки.",
        ...history,
        "Сотрудник: " + input,
      ].join("\n");
    }
    setBusy(true);
    setError("");
    try {
      const result = await request<{
        answer: string;
        found_in_kb: boolean;
        source_material?: string | null;
        source_section?: string | null;
        used_llm: boolean;
      }>("ai/chat", {
        method: "POST",
        json: { employee_id: user.id, block_id: blockId, message },
      });
      setAnswer(result.answer);
      setSource([result.source_material, result.source_section].filter(Boolean).join(" · "));
      if (startQuiz || quiz) {
        const continuing = result.used_llm && result.found_in_kb;
        setQuiz(continuing);
        const previous = startQuiz ? [] : [...history, "Сотрудник: " + input];
        setHistory(continuing ? [...previous, "Пиг: " + result.answer].slice(-8) : []);
        if (continuing) setQuestion("");
        else setError("Пиг не смог продолжить проверку по теме. Можно задать вопрос куратору.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    setError("");
    if (!question.trim()) return;
    setBusy(true);
    try {
      await createSupport(user.id, question, blockId);
      setQuiz(false);
      setHistory([]);
      setSource("");
      setAnswer("Вопрос отправлен куратору.");
      setQuestion("");
      setTickets(await getSupport(user.id));
    } catch (e) {
      setError((e as Error).message);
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
            {quiz ? "Твой ответ" : "Твой вопрос"}
            <textarea
              className="input"
              disabled={busy}
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={quiz ? "Объясни свой ответ" : "Например: кто согласует закупку?"}
            />
          </label>
          <div className="actions">
            <button
              className="primary"
              disabled={busy || !question.trim()}
              onClick={() => ask()}
            >
              {quiz ? "Проверить ответ" : "Спросить Пига"}
            </button>
            <button
              className="secondary"
              disabled={busy || !question.trim()}
              onClick={send}
            >
              Спросить куратора
            </button>
          </div>
          {blockId && (
            <button className="secondary" disabled={busy} onClick={() => {
              if (!quiz) return void ask(true);
              setQuiz(false);
              setHistory([]);
              setAnswer("");
              setSource("");
              setError("");
            }}>{quiz ? "Завершить проверку" : "Проверь меня по теме"}</button>
          )}
          {busy && <p className="small" role="status">Ждём ответ…</p>}
          {error && <p className="hint" role="alert">{error}</p>}
          {answer && (
            <Card title="Ответ">
              <p className="preline" aria-live="polite">{answer}</p>
              {source && <p className="small">Источник: {source}</p>}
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
