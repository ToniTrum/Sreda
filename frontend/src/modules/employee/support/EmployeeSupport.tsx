import { useSearchParams } from "react-router-dom";
import { useSupport } from "../../../shared/hooks/useSupport";
import { ask, status } from "../../../shared/api/support";
export function EmployeeSupport() {
  const [params, set] = useSearchParams();
  const { team, message, submit } = useSupport();
  if (!team) return <p role="alert">{message}</p>;
  const employee = team.employees.find((e) => e.id === params.get("employee"));
  const questions = team.support.filter((q) => q.employeeId === employee?.id);
  return (
    <main className="main">
      <h1>Вопрос наставнику</h1>
      <section className="box">
        <label>
          Сотрудник для локальной проверки
          <select
            value={employee?.id ?? ""}
            onChange={(e) => set({ employee: e.target.value })}
          >
            <option value="">Выберите сотрудника</option>
            {team.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {e.position}
              </option>
            ))}
          </select>
        </label>
        {!team.employees.length &&
          "Сначала добавьте сотрудника в кабинете руководителя."}
      </section>
      {employee && (
        <div key={employee.id} className="homegrid">
          <form
            className="box"
            onSubmit={(e) =>
              submit(e, (get) =>
                ask(employee.id, get("text"), {
                  lesson: get("lesson"),
                  assistant: get("assistant"),
                  sources: get("sources"),
                }),
              )
            }
          >
            <label>
              Вопрос
              <textarea required name="text" />
            </label>
            <details>
              <summary>Добавить контекст</summary>
              <label>
                Урок или задание
                <input name="lesson" />
              </label>
              <label>
                Предыдущие ответы Пикса
                <textarea name="assistant" />
              </label>
              <label>
                Источники
                <textarea name="sources" />
              </label>
            </details>
            <button className="primary">Отправить вопрос</button>
            <p role="status">{message}</p>
          </form>
          <section className="box" aria-live="polite">
            <h2>Мои обращения</h2>
            {!questions.length && "Вопросов пока нет."}
            {questions.map((q) => (
              <article key={q.id}>
                <small>
                  {status(q)} · {q.owner || "Наставник"}
                </small>
                <h3>{q.text}</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {q.response || "Ожидает ответа"}
                </p>
              </article>
            ))}
          </section>
        </div>
      )}
    </main>
  );
}
