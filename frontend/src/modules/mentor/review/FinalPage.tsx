import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loadTeam } from "../../../shared/team";
import {
  history,
  evidence,
  record,
  marks,
  outcomes,
  type Decision,
} from "../../../shared/api/acceptance";
const url = (id: string) => "/mentor/review/final/" + encodeURIComponent(id);
export function Queue() {
  try {
    const people = loadTeam().employees;
    return (
      <section className="box">
        <h2>Итоговая приёмка</h2>
        {!people.length && "Добавьте сотрудника в команду."}
        {people.map((p) => (
          <Link className="row" key={p.id} to={url(p.id)}>
            {p.name} · {p.position} →
          </Link>
        ))}
      </section>
    );
  } catch {
    return <p>Ошибка чтения команды.</p>;
  }
}
function Proof({ proof }: { proof: Decision["proof"] }) {
  return (
    <details>
      <summary>Доказательства по обучению и работам</summary>
      {proof.criteria.map((c) => (
        <article key={c.key}>
          <h3>{c.title}</h3>
          {!c.attempts.length && "Нет попыток"}
          {c.attempts.map((a) => (
            <div key={a.id}>
              <small>
                {new Date(a.date).toLocaleString()} ·{" "}
                {
                  {
                    passed: "Зачтено",
                    retry: "Доработка",
                    pending: "На проверке",
                  }[a.status]
                }
              </small>
              <p>Ответ · {a.answer}</p>
              {a.error && <p>Ошибка · {a.error}</p>}
              {a.feedback && <p>Разбор · {a.feedback}</p>}
            </div>
          ))}
        </article>
      ))}
      {proof.works.map((w) => (
        <p key={w.id}>
          {w.text} · {w.response || "На проверке"}
        </p>
      ))}
    </details>
  );
}
function Log({ rows }: { rows: Decision[] }) {
  return (
    <>
      <p>{rows[0]?.result ?? "Решение пока не принято."}</p>
      {rows.map((d) => (
        <details key={d.id}>
          <summary>
            {new Date(d.date).toLocaleString()} · {d.author} · {d.result}
          </summary>
          <p>{d.reason}</p>
          {d.repeat && (
            <p>
              Повторить ·{" "}
              {d.proof.criteria.find((c) => c.key === d.repeat)?.title}
            </p>
          )}
          {[...d.checks, ...d.practice].map((c, i) => (
            <p key={i}>
              {c.title} · {c.mark} · {c.note}
            </p>
          ))}
          <Proof proof={d.proof} />
        </details>
      ))}
    </>
  );
}
export function AcceptanceCard({ id }: { id: string }) {
  try {
    return (
      <section className="box">
        <h2>Итоговая приёмка</h2>
        <Log rows={history(id)} />
        <Link className="textlink" to={url(id)}>
          Открыть приёмку →
        </Link>
      </section>
    );
  } catch {
    return <p>Ошибка чтения решений.</p>;
  }
}
function Fields({ prefix }: { prefix: string }) {
  return (
    <>
      <label>
        Отметка
        <select name={prefix}>
          {marks.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label>
        Наблюдение или пояснение
        <textarea name={prefix + "note"} />
      </label>
    </>
  );
}
export function FinalPage() {
  const { id = "" } = useParams();
  try {
    return (
      <Editor key={id} id={id} initial={history(id)} proof={evidence(id)} />
    );
  } catch {
    return <p>Сотрудник или данные приёмки недоступны.</p>;
  }
}
function Editor({
  id,
  initial,
  proof,
}: {
  id: string;
  initial: Decision[];
  proof: Decision["proof"];
}) {
  const [rows, set] = useState(initial);
  const [titles, add] = useState(
    initial[0]?.practice.map((c) => c.title) ?? [""],
  );
  const [message, notify] = useState("");
  return (
    <>
      <Link to={"/mentor/employees/" + encodeURIComponent(id)}>
        ← Карточка сотрудника
      </Link>
      <h2>Итоговая приёмка · {proof.name}</h2>
      <section className="box">
        <Log rows={rows} />
      </section>
      <form
        key={rows[0]?.id}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (k: string) => String(data.get(k) ?? "").trim();
          const check = (k: string, title: string) => ({
            title,
            mark: read(k),
            note: read(k + "note"),
          });
          const practice = titles.map((_, i) =>
            check("p" + i, read("title" + i)),
          );
          try {
            set(
              record(id, proof, rows[0]?.id, {
                practice,
                checks: proof.criteria.map((c, i) => check("c" + i, c.title)),
                author: read("author"),
                reason: read("reason"),
                repeat: read("repeat"),
                result: read("result"),
              }),
            );
            add(practice.map((c) => c.title));
            notify("Решение сохранено.");
          } catch (err) {
            notify(err instanceof Error ? err.message : "Ошибка сохранения");
          }
        }}
      >
        <div className="homegrid">
          <section className="box">
            <h2>Учебные критерии</h2>
            <Proof proof={proof} />
            {!proof.criteria.length && "Нет назначенных блоков."}
            {proof.criteria.map((c, i) => (
              <fieldset key={c.key}>
                <legend>{c.title}</legend>
                <Fields prefix={"c" + i} />
              </fieldset>
            ))}
          </section>
          <section className="box">
            <h2>Реальная практика</h2>
            {titles.map((t, i) => (
              <fieldset key={i}>
                <legend>Наблюдение {i + 1}</legend>
                <label>
                  Критерий
                  <input
                    required
                    name={"title" + i}
                    defaultValue={t}
                    readOnly={i < (rows[0]?.practice.length ?? 0)}
                  />
                </label>
                <Fields prefix={"p" + i} />
              </fieldset>
            ))}
            <button type="button" onClick={() => add([...titles, ""])}>
              Добавить критерий
            </button>
            {titles.length > Math.max(1, rows[0]?.practice.length ?? 0) && (
              <button type="button" onClick={() => add(titles.slice(0, -1))}>
                Убрать последний
              </button>
            )}
          </section>
        </div>
        <section className="box">
          <label>
            Решение
            <select required name="result">
              <option value="">Выберите решение</option>
              {outcomes.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label>
            Блок для повторения
            <select name="repeat">
              <option value="">Без направления</option>
              {proof.criteria.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Автор решения
            <input required name="author" />
          </label>
          <label>
            Обоснование
            <textarea required name="reason" />
          </label>
          <button className="primary">Сохранить решение</button>
        </section>
      </form>
      <p role="status">{message}</p>
    </>
  );
}
