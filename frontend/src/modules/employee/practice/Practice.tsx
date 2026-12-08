import { Exam } from "../learning/Exam";
import { BlockMedia } from "../../../shared/BlockMedia";
import Markdown from "react-markdown";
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
            <Markdown>{b.theory_markdown}</Markdown><BlockMedia items={b.media_items} />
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
                .filter((t) => t.task_type !== "case" || !t.payload.suppliers?.length)
                .map((t) => t.task_type === "oral_exam"
                  ? <Exam key={person + t.id} task={t.id} employee={person} question={t.question} maxAttempts={t.max_attempts} />
                  : <Other key={person + t.id} t={t} id={person} />)}
            {person &&
              b.tasks
                .filter((t) => t.task_type === "case" && t.payload.suppliers?.length)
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
