// <<<<<<< front_worker
// import{useEffect,useState}from'react';import{useApp}from'../../../app/providers';import{navigate}from'../../../app/router';import{getAttempts}from'../../../shared/api/client';import{Card,Heading,Empty}from'../../../shared/ui';
// export default function Practice(){const{user,roadmap}=useApp();const[attempts,setAttempts]=useState<Record<string,unknown>[]>([]);useEffect(()=>{getAttempts(user.id).then(setAttempts).catch(()=>setAttempts([]))},[user.id]);const practice=roadmap.steps.filter(s=>s.block_type==='practice'||s.block_type==='simulator'||s.block_type==='sandbox');return <><Heading title="Практика" subtitle="Рабочие задачи и результаты попыток."/><div className="frame stack">{practice.map(s=><Card key={s.step_id} title={s.module_title}><p className="bodytext">{s.block_title}</p><span className="pill">{s.status==='completed'?'Завершено':s.status==='locked'?'Откроется позже':'Доступно'}</span><div className="actions"><button className="primary" disabled={s.status==='locked'} onClick={()=>navigate('lesson',s.block_id)}>Открыть задачу →</button></div></Card>)}{!practice.length&&<Empty>Практические задания пока не назначены.</Empty>}{attempts.length>0&&<Card title="История попыток">{attempts.map((a,i)=><div className="row" key={String(a.id||i)}><span><b>Задание {String(a.task_id)}</b><small>Попытка {String(a.attempt_number)} · {String(a.score)} баллов</small></span><span className="end">{a.passed?'✓':'↻'}</span></div>)}</Card>}</div></>}
// =======

import { portal, post } from "../../../shared/api/platform";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Remote, Action } from "../../../shared/Remote";
import {
  users,
  answer,
  detail,
  type Task,
  type Attempt,
} from "../../../shared/api/practice";
function Case({ t, id }: { t: Task; id: string }) {
  const [result, set] = useState<Attempt>();
  return (
    <section className="box">
      <h2>{t.question}</h2>
      <p>{t.criteria.join(" · ")}</p>
      {result ? (
        <>
          <p>
            Попытка {result.attempt_number} · {result.ai_feedback.summary}
          </p>
          <button onClick={() => set(undefined)}>Новая попытка</button>
        </>
      ) : (
        <Action
          label="Отправить решение"
          save={async (d) =>
            set(
              await answer(
                t.id,
                id,
                String(d.get("selected")),
                String(d.get("text")),
              ),
            )
          }
        >
          <label>
            Предложение
            <select required name="selected">
              <option value="">Выберите предложение</option>
              {t.payload.suppliers?.map((o) => (
                <option key={o.id} value={o.id}>
                  {[
                    o.name,
                    o.price && o.price + " ₽",
                    o.days && o.days + " дн.",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Обоснование
            <textarea required name="text" />
          </label>
        </Action>
      )}
    </section>
  );
}
export function Practice() {
  const { id = "" } = useParams(),
    [person, set] = useState(
      new URLSearchParams(location.search).get("employee") || "",
    );
  return (
    <main className="main">
      <Remote key={id} load={() => Promise.all([detail(id), users()])}>
        {([b, people]) => (
          <>
            {person && <Link to={portal(person)}>← Мой маршрут</Link>}
            {person && !b.tasks.length && (
              <Action
                label="Завершить изучение"
                save={async () => {
                  await post("blocks/" + encodeURIComponent(id) + "/complete", {
                    employee_id: person,
                  });
                }}
              />
            )}
            <h1>{b.title}</h1>
            <p style={{ whiteSpace: "pre-line" }}>{b.theory_markdown}</p>
            <label>
              Сотрудник для проверки
              <select value={person} onChange={(e) => set(e.target.value)}>
                <option value="">Выберите сотрудника</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
            </label>
            {person &&
              b.tasks
                .filter((t) => t.task_type !== "case")
                .map((t) => <Other key={person + t.id} t={t} id={person} />)}
            {person &&
              b.tasks
                .filter((t) => t.task_type === "case")
                .map((t) => <Case key={person + t.id} id={person} t={t} />)}
          </>
        )}
      </Remote>
    </main>
  );
}

function Other({ t, id }: { t: Task; id: string }) {
  const [result, set] = useState<Attempt>();
  const items = t.payload.items ?? [];
  const options = (rows: { id: string; text: string }[]) => (
    <select name="option" required>
      <option value="">Выберите</option>
      {rows.map((x) => (
        <option key={x.id} value={x.id}>
          {x.text}
        </option>
      ))}
    </select>
  );
  return (
    <section className="box">
      <h2>{t.question}</h2>
      <Action
        label="Отправить ответ"
        save={async (d) => {
          const order = d.getAll("option");
          if (new Set(order).size !== order.length)
            throw Error("Каждый этап выбирается один раз.");
          const user_answer =
            t.task_type === "sequence"
              ? { order }
              : t.task_type === "single_choice"
                ? { selected: order[0] }
                : { text: d.get("text") };
          set(
            (await post("tasks/" + encodeURIComponent(t.id) + "/submit", {
              employee_id: id,
              user_answer,
            })) as Attempt,
          );
        }}
      >
        {t.task_type === "sequence" ? (
          items.map((x, i) => (
            <label key={x.id}>
              Этап {i + 1}
              {options(items)}
            </label>
          ))
        ) : t.task_type === "single_choice" ? (
          <label>Ответ{options(t.payload.options ?? [])}</label>
        ) : (
          <label>
            Текст ответа
            <textarea required name="text" />
          </label>
        )}
      </Action>
      {result && <p>{result.ai_feedback.summary}</p>}
    </section>
  );
}