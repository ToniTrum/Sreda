import { Link, useParams } from "react-router-dom";
import { Remote, Action } from "../../shared/Remote";
import {
  roadmap,
  tickets,
  summary,
  field,
  post,
} from "../../shared/api/platform";
import { enc, verdicts } from "../../shared/api/practice";
export function EmployeeRoute() {
  const { id = "" } = useParams();
  return (
    <main className="main">
      <Remote
        key={id}
        load={() => Promise.all([summary(id), roadmap(id), tickets(id)])}
      >
        {([p, r, q], refresh) => (
          <>
            <h1>{p.full_name}</h1>
            <p>
              {verdicts[p.readiness_verdict]} · {p.readiness_comment}
            </p>
            <section className="box">
              <h2>Мой маршрут</h2>
              <p>
                Завершено {p.completed_steps} из {p.total_steps}
              </p>
              {!r.steps.length && "Маршрут пока не назначен."}
              {r.steps.map((s) =>
                s.status === "locked" ? (
                  <p key={s.block_id}>{s.block_title} · Заблокирован</p>
                ) : (
                  <Link
                    className="row"
                    key={s.block_id}
                    to={
                      "/employee/practice/" +
                      enc(s.block_id) +
                      "?employee=" +
                      enc(id)
                    }
                  >
                    {s.block_title} ·{" "}
                    {s.status === "completed" ? "Завершён" : "Открыть"} →
                  </Link>
                ),
              )}
            </section>
            <section className="box">
              <h2>Обращения</h2>
              <Action
                label="Отправить вопрос"
                save={async (d) => {
                  await post("support-requests", {
                    employee_id: id,
                    question: field(d, "question"),
                    block_id: d.get("block") || null,
                  });
                  refresh();
                }}
              >
                <label>
                  Блок
                  <select name="block">
                    <option value="">Общий вопрос</option>
                    {r.steps.map((s) => (
                      <option key={s.block_id} value={s.block_id}>
                        {s.block_title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Вопрос
                  <textarea required name="question" />
                </label>
              </Action>
              {q.map((t) => (
                <article key={t.id}>
                  <h3>{t.question}</h3>
                  <p>
                    {t.assignee_name} · {t.answer || "Ожидает ответа"}
                  </p>
                </article>
              ))}
            </section>
          </>
        )}
      </Remote>
    </main>
  );
}
