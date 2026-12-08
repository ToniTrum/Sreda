import { useEffect, useState } from "react";
import { ApiError, request } from "../../../shared/api/client";
import { track } from "../../../shared/api/employeeWorkspace";
import { Card } from "../../../shared/ui";
import { VoiceAnswer } from "./VoiceAnswer";
import { ExamResult, type Result } from "./ExamResult";

type Session = Result & {
  session_id: string; employee_id: string; task_id: string; status: "in_progress" | "finished";
  attempt_id?: number | null;
  messages: { role: "user" | "assistant"; text: string }[]; ai_reply: string;
};

export function Exam({ employee, task, question, maxAttempts, refresh }: {
  employee: string; task: string; question: string; maxAttempts?: number; refresh?: () => Promise<void>;
}) {
  const key = "sreda.exam." + JSON.stringify([employee, task]);
  const [saved, remember] = useState(() => sessionStorage.getItem(key));
  const [oral, mode] = useState(Boolean(saved));
  const [session, setSession] = useState<Session>();
  const [written, write] = useState("");
  const [reply, answer] = useState("");
  const [result, setResult] = useState<Result>();
  const [busy, wait] = useState("");
  const [error, fail] = useState("");
  const [retry, reload] = useState(0);
  const path = "ai/oral-exam/";
  useEffect(() => {
    if (!saved) return;
    const controller = new AbortController();
    wait("Восстанавливаем экзамен…");
    fail("");
    request<Session>(path + encodeURIComponent(saved), { signal: controller.signal }).then(s => {
      if (controller.signal.aborted) return;
      if (s.employee_id !== employee || s.task_id !== task) throw new ApiError("Сессия не относится к этому заданию.", 404);
      setSession(s);
    }).catch(e => {
      if (controller.signal.aborted) return;
      fail(e.message);
      if (e instanceof ApiError && e.status === 404) { sessionStorage.removeItem(key); remember(null); }
    }).finally(() => { if (!controller.signal.aborted) wait(""); });
    return () => controller.abort();
  }, [saved, retry, employee, task, key]);
  const attemptId = session?.attempt_id;
  const [detail, setDetail] = useState<(Result & { id: number })>();
  useEffect(() => {
    if (!attemptId) return;
    const controller = new AbortController();
    request<(Result & { id: number; task_id: string })[]>(
      "employees/" + encodeURIComponent(employee) + "/attempts", { signal: controller.signal },
    ).then(rows => {
      const completed = rows.find(row => row.id === attemptId);
      if (!controller.signal.aborted && completed) {
        setDetail({ ...completed, attempts_left: maxAttempts == null ? undefined :
          Math.max(0, maxAttempts - rows.filter(row => row.task_id === task).length) });
      }
    }).catch(() => { /* The session already contains the verdict and recommendations. */ });
    return () => controller.abort();
  }, [attemptId, employee, task, maxAttempts]);
  async function send() {
    fail("");
    wait("ИИ-экзаменатор анализирует ответ…");
    try {
      if (!oral) {
        setResult(await request<Result>("tasks/" + encodeURIComponent(task) + "/submit", {
          method: "POST", json: { employee_id: employee, user_answer: { text: written.trim() } },
        }));
      } else {
        const next = await request<Session>(session ? path + encodeURIComponent(session.session_id) + "/answer" : path + "start", {
          method: "POST", json: session ? { answer_text: reply.trim() } : { employee_id: employee, task_id: task },
        });
        setSession(next);
        sessionStorage.setItem(key, next.session_id);
        answer("");
        if (next.status !== "finished") return;
      }
      void track(employee, "task_submitted", { task_id: task });
      await refresh?.();
    } catch (e) {
      fail((e as Error).message);
      if (oral && session?.status === "in_progress") {
        remember(session.session_id);
        setSession(undefined);
      }
    } finally { wait(""); }
  }
  return <Card title={question}>
    <div className="actions">{[false,true].map(dialog => <button key={String(dialog)}
      className={oral === dialog ? "primary" : "secondary"} aria-pressed={oral === dialog} disabled={!!busy}
      onClick={() => { mode(dialog); fail(""); }}>{dialog ? "Устно с ИИ-экзаменатором" : "Письменный ответ"}</button>)}</div>
    {oral ? <>
      {session?.messages.map((m,i) => <div className="row" key={i}><div>
        <b>{m.role === "assistant" ? "Экзаменатор" : "Твой ответ"}</b><p className="preline">{m.text}</p>
      </div></div>)}
      {!session && <button className="primary" disabled={!!busy} onClick={() => saved ? reload(v => v + 1) : send()}>
        {saved ? "Восстановить сессию" : "Начать экзамен"}</button>}
      {session?.status === "in_progress" && <VoiceAnswer key="oral" value={reply} change={answer} disabled={!!busy} submit={send} />}
      {session?.status === "finished" && <><ExamResult result={detail && detail.id === attemptId ? { ...session, ...detail } : session} employee={employee} />
        <button className="secondary" disabled={!!busy} onClick={() => {
          sessionStorage.removeItem(key); remember(null); setSession(undefined); answer(""); fail("");
        }}>Новая попытка</button></>}
    </> : <>
      <VoiceAnswer key="written" value={written} change={write} disabled={!!busy} submit={send} />
      {result && <ExamResult result={result} employee={employee} />}
    </>}
    {busy && <p role="status" className="hint">{busy}</p>}
    {error && <p role="alert">{error}</p>}
  </Card>;
}
