import { Link, useParams } from "react-router-dom";
import { Remote, Action } from "../../../shared/Remote";
import {
  report,
  card,
  verify,
  readiness,
  verdicts,
} from "../../../shared/api/practice";
export function ServerReview() {
  const { id } = useParams();
  return (
    <section className="box">
      <h2>{id ? "Карточка сотрудника на сервере" : "Попытки на сервере"}</h2>
      <Remote key={id} load={() => report(id)}>
        {({ people, rows, tasks }, refresh) => {
          const p = id ? people[0] : undefined;
          if (id && !p) return <p>Сотрудник не найден.</p>;
          return (
            <>
              {p && (
                <>
                  <h2>{p.full_name}</h2>
                  <p>
                    {verdicts[p.readiness_verdict]} · {p.readiness_comment}
                  </p>
                </>
              )}
              {!rows.length && <p>Попыток пока нет.</p>}
              {rows
                .sort(
                  (a, b) =>
                    Number(a.manager_verified) - Number(b.manager_verified) ||
                    b.id - a.id,
                )
                .map((a) => {
                  const task = tasks.find((x) => x.id === a.task_id);
                  const offer = task?.payload.suppliers?.find(
                    (o) => o.id === a.user_answer.selected,
                  );
                  return (
                    <details key={a.id}>
                      <summary>
                        {people.find((x) => x.id === a.employee_id)?.full_name}{" "}
                        · {task?.question ?? a.task_id} · Попытка{" "}
                        {a.attempt_number} ·{" "}
                        {a.manager_verified ? "Проверена" : "Ожидает проверки"}
                      </summary>
                      <time>{new Date(a.created_at).toLocaleString()}</time>
                      {a.user_answer.selected && <p>Выбор · {offer?.name ?? task?.payload.options?.find(o => o.id === a.user_answer.selected)?.text ?? a.user_answer.selected}</p>}
                      <p>
                        Обоснование ·{" "}
                        {a.user_answer.text ?? (a.user_answer.transcript ? "Диалог экзамена ниже" : JSON.stringify(a.user_answer))}
                      </p>
                      {a.user_answer.transcript?.map((message,i)=><div className="hint" key={i}><b>{message.role === "assistant" ? "Экзаменатор" : "Сотрудник"}</b><p style={{whiteSpace:"pre-wrap"}}>{message.text}</p></div>)}
                      <p>Критерии · {task?.criteria.join(" · ")}</p>
                      <p>
                        {(task?.task_type === "text" || task?.task_type === "oral_exam" || task?.task_type === "case") ? "Оценка LLM" : "Автоматическая проверка"} · {a.ai_feedback.passed ? "Зачтено" : "На доработку"} · {a.ai_feedback.score} ·{" "}
                        {a.ai_feedback.summary}
                      </p>
                      <p>{a.ai_feedback.mistakes?.join(" · ")}</p>
                      {a.ai_feedback.study_recommendations?.length ? <><b>Рекомендации ИИ</b><ul>{a.ai_feedback.study_recommendations.map((r,i)=><li key={i}>{r}</li>)}</ul></> : null}
                      {a.manager_verified ? (
                        <p>
                          Решение наставника · {a.score}/100 ·{" "}
                          {a.passed ? "Зачтено" : "На доработку"} ·{" "}
                          {a.manager_comment}
                        </p>
                      ) : (
                        <Action
                          label="Сохранить оценку"
                          save={async (d) => {
                            await verify(
                              a.id,
                              Number(d.get("score")),
                              d.get("passed") === "yes",
                              String(d.get("comment")),
                            );
                            refresh();
                          }}
                        >
                          <label>
                            Балл
                            <input
                              required
                              type="number"
                              min="0"
                              max="100"
                              name="score"
                              defaultValue={a.score}
                            />
                          </label>
                          <label>
                            Результат
                            <select
                              name="passed"
                              defaultValue={a.passed ? "yes" : "no"}
                            >
                              <option value="yes">Зачтено</option>
                              <option value="no">На доработку</option>
                            </select>
                          </label>
                          <label>
                            Комментарий наставника
                            <textarea name="comment" required />
                          </label>
                        </Action>
                      )}
                      {!id && (
                        <Link className="textlink" to={card(a.employee_id)}>
                          К карточке и итоговому решению →
                        </Link>
                      )}
                    </details>
                  );
                })}
              {p && (
                <details>
                  <summary>Итоговая готовность</summary>
                  <small>
                    Сервер сохраняет текущий вердикт и комментарий. Опишите
                    наблюдения в обосновании.
                  </small>
                  <Action
                    label="Сохранить готовность"
                    save={async (d) => {
                      await readiness(
                        p.id,
                        String(d.get("verdict")),
                        String(d.get("reason")),
                        d.has("observed"),
                      );
                      refresh();
                    }}
                  >
                    <label>
                      Вердикт
                      <select name="verdict" defaultValue={p.readiness_verdict}>
                        {Object.entries(verdicts).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <input type="checkbox" name="observed" /> Реальная
                      практика и обязательные критерии подтверждены
                    </label>
                    <label>
                      Обоснование решения
                      <textarea required name="reason" />
                    </label>
                  </Action>
                </details>
              )}
            </>
          );
        }}
      </Remote>
    </section>
  );
}
