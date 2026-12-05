import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSupport } from "../../../shared/hooks/useSupport";
import { status, statuses, resolve } from "../../../shared/api/support";
export function SupportPage() {
  const { id } = useParams();
  const [params, set] = useSearchParams();
  const filter = params.get("status") ?? "";
  const { team, message, submit } = useSupport();
  if (!team) return <p role="alert">{message}</p>;
  const name = (id: string) => {
    const e = team.employees.find((x) => x.id === id);
    return e ? e.name + " · " + e.position : "Сотрудник недоступен";
  };
  const base = "/mentor/support";
  const search = filter ? "?" + params.toString() : "";
  const list = team.support.filter((q) => !filter || filter === status(q));
  if (!id)
    return (
      <section className="box">
        <h2>Очередь вопросов</h2>
        <Link className="textlink" target="_blank" to="/employee/support">
          Открыть форму сотрудника ↗
        </Link>
        <label>
          Статус
          <select
            value={filter}
            onChange={(e) =>
              set(e.target.value ? { status: e.target.value } : {})
            }
          >
            <option value="">Все</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <p>Обращений · {list.length}</p>
        {!list.length && "В этой очереди пока нет вопросов."}
        {list.map((q) => (
          <Link
            className="row"
            key={q.id}
            to={base + "/" + encodeURIComponent(q.id) + search}
          >
            <span>
              <small>
                {status(q)} · {name(q.employeeId)}
              </small>
              <br />
              {q.text}
            </span>
          </Link>
        ))}
      </section>
    );
  const q = team.support.find((x) => x.id === id);
  const back = <Link to={base + search}>← К очереди</Link>;
  if (!q)
    return (
      <>
        {back}
        <p>Обращение не найдено.</p>
      </>
    );
  return (
    <>
      {back}
      <div className="homegrid">
        <section className="box">
          <small>
            {status(q)} · {name(q.employeeId)}
          </small>
          <h2>{q.text}</h2>
          {q.created && <time>{new Date(q.created).toLocaleString()}</time>}
          <dl>
            {[
              ["Урок или задание", q.lesson],
              ["Предыдущие ответы Пикса", q.assistant],
              ["Источники", q.sources],
              ["Ответственный", q.owner || "Наставник"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>
                  <strong>{k}</strong>
                </dt>
                <dd style={{ whiteSpace: "pre-wrap" }}>{v || "Нет данных"}</dd>
              </div>
            ))}
          </dl>
          {q.transfers?.map((t, i) => (
            <p key={i}>
              Передано · {t.owner} · {new Date(t.date).toLocaleString()}
            </p>
          ))}
        </section>
        <section className="box">
          <h2>Ответ наставника</h2>
          {q.response ? (
            <>
              <p style={{ whiteSpace: "pre-wrap" }}>{q.response}</p>
              {q.answered && (
                <small>{new Date(q.answered).toLocaleString()}</small>
              )}
            </>
          ) : (
            <>
              <form
                onSubmit={(e) =>
                  submit(e, (get) => resolve(q, "answer", get("answer")))
                }
              >
                <label>
                  Ответ сотруднику
                  <textarea required name="answer" />
                </label>
                <button className="primary">Ответить и закрыть</button>
              </form>
              <details>
                <summary>Передать обращение</summary>
                <form
                  onSubmit={(e) =>
                    submit(e, (get) => resolve(q, "transfer", get("owner")))
                  }
                >
                  <label>
                    Новый ответственный
                    <input required name="owner" />
                  </label>
                  <button className="secondary">Передать</button>
                </form>
              </details>
            </>
          )}
          <p role="status">{message}</p>
        </section>
      </div>
    </>
  );
}
