import { useEffect, useState } from "react";
import { request } from "../../../shared/api/client";
import { positions } from "../../../shared/api/platform";
import { Remote } from "../../../shared/Remote";
import { Feedback } from "../../../shared/ui";

type Analytics = {
  total_attempts: number;
  failed_attempts: number;
  total_support_requests: number;
  problem_blocks: { block_id: string; block_title: string; failed_attempts: number; support_questions: number }[];
  frequent_questions: string[];
  ai_recommendations: string[];
  used_llm: boolean;
};

type Audit = {
  coverage_score: number;
  covered_topics: string[];
  missing_topics: string[];
  recommendations: string[];
  used_llm: boolean;
};

function Items({ list, empty }: { list: string[]; empty: string }) {
  return list.length ? <ul>{list.map((text, i) => <li key={i}>{text}</li>)}</ul> : <p>{empty}</p>;
}

function Mode({ llm }: { llm: boolean }) {
  return <span className="pill">{llm ? "Анализ ИИ" : "Резервный анализ"}</span>;
}

function Loading({ label }: { label: string }) {
  return <Feedback tone="loading"><progress aria-label={label} /> {label}</Feedback>;
}

function RoadmapAudit({ jobs }: { jobs: Awaited<ReturnType<typeof positions>> }) {
  const [position, select] = useState(jobs[0]?.id ?? "");
  const [result, setResult] = useState<Audit>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    if (!position || busy) return;
    setBusy(true);
    setResult(undefined);
    setError("");
    try {
      setResult(await request<Audit>("ai/check-roadmap", { method: "POST", json: { position_id: position } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    {jobs.length ? <>
      <label>Должность
        <select value={position} disabled={busy} onChange={e => {
          select(e.target.value);
          setResult(undefined);
          setError("");
        }}>{jobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}</select>
      </label>
      <button className="primary" disabled={busy} onClick={check}>Проверить покрытие</button>
    </> : <p>Пока нет должностей для проверки.</p>}
    {busy && <Loading label="Проверяем покрытие тем…" />}
    {error && <Feedback tone="error">{error}</Feedback>}
    {result && <>
      <h3>Покрытие тем · {result.coverage_score}%</h3>
      <Mode llm={result.used_llm} />
      <h3>Покрытые темы</h3>
      <Items list={result.covered_topics} empty="Покрытых тем не найдено." />
      <h3>Пропущенные темы</h3>
      <Items list={result.missing_topics} empty="Пропусков не найдено." />
      <h3>Рекомендации по программе</h3>
      <Items list={result.recommendations} empty="Рекомендаций пока нет." />
    </>}
  </>;
}

export function TrainingAnalytics() {
  const [data, setData] = useState<Analytics>();
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    request<Analytics>("ai/analytics", { signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [version]);

  return <>
    <section className="box">
      <h2>ИИ-рекомендации и выводы</h2>
      {error ? <Feedback tone="error">{error}</Feedback> : !data && <Loading label="Анализируем обучение…" />}
      {data && <>
        <Mode llm={data.used_llm} />
        <p>Всего попыток · {data.total_attempts}　Неудачных · {data.failed_attempts}　Обращений · {data.total_support_requests}</p>
        <Items list={data.ai_recommendations} empty="Рекомендаций пока нет." />
      </>}
      {(data || error) && <button className="secondary" onClick={() => {
        setData(undefined);
        setError("");
        refresh(v => v + 1);
      }}>Обновить аналитику</button>}
    </section>
    {data && <>
      <section className="box">
        <h2>Проблемные учебные блоки</h2>
        {data.problem_blocks.length ? data.problem_blocks.map(block => <div className="row" key={block.block_id}>
          <div><b>{block.block_title}</b><small>Неудачных попыток · {block.failed_attempts} · Обращений · {block.support_questions}</small></div>
        </div>) : <p>Проблемных блоков пока нет.</p>}
      </section>
      <section className="box">
        <h2>Вопросы сотрудников</h2>
        <Items list={data.frequent_questions} empty="Вопросов из обращений пока нет." />
      </section>
    </>}
    <section className="box">
      <h2>ИИ-аудит программы обучения</h2>
      <Remote load={positions}>{jobs => <RoadmapAudit jobs={jobs} />}</Remote>
    </section>
  </>;
}
