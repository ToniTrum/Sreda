import {blockTitle} from "../../../shared/library";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  report,
  nameSkill,
  stats,
  type Tasks,
} from "../../../shared/api/analytics";
const status = {
  passed: "Зачтено",
  retry: "На доработку",
  pending: "На проверке",
};
const pct = (n: number, d: number) => Math.round((100 * n) / d) + "%";
function Skill({ tasks }: { tasks: Tasks }) {
  const b = tasks[0].block;
  const s = stats(tasks);
  const title = b?.skill ?? blockTitle(b?.text ?? "Недоступен");
  return (
    <article className="box">
      <h3>{title}</h3>
      {s.graded ? (
        <>
          <p>
            {pct(s.passed, s.graded)} · зачтено {s.passed} из {s.graded}{" "}
            оценённых
          </p>
          <meter aria-label={title} value={s.passed} max={s.graded} />
        </>
      ) : (
        <p>{s.total ? "Ожидает проверки" : "Нет попыток"}</p>
      )}
      <small>
        Оценено назначений · {s.graded} из {tasks.length}. Попыток на проверке ·{" "}
        {s.pending}
      </small>
      <details>
        <summary>Подтверждающие задания</summary>
        {tasks.map((t, i) => (
          <section key={i}>
            <h3>
              {t.person.name} · {t.route.name}
            </h3>
            <p style={{whiteSpace:"pre-line"}}>{t.block?.text}</p>
            {!t.tries.length && "Нет попыток"}
            {t.tries.map((a) => (
              <details key={a.id}>
                <summary>
                  {new Date(a.date).toLocaleString()} · {status[a.status]}
                </summary>
                <p>Ответ · {a.answer}</p>
                {a.error && <p>Ошибка · {a.error}</p>}
                {a.feedback && <p>Разбор · {a.feedback}</p>}
                <Link
                  className="textlink"
                  to={
                    "/mentor/employees/" +
                    t.person.id +
                    "#attempt-" +
                    encodeURIComponent(a.id)
                  }
                >
                  К результату →
                </Link>
              </details>
            ))}
            {t.check && (
              <p>
                Приёмка от {new Date(t.decision.date).toLocaleString()} ·{" "}
                {t.decision.author} · {t.check.mark} · {t.check.note}
              </p>
            )}
          </section>
        ))}
      </details>
    </article>
  );
}
export function AnalyticsPage() {
  const [id, choose] = useState("");
  const [notice, set] = useState({ text: "" });
  let data;
  try {
    data = report(id);
  } catch {
    return <p role="alert">Не удалось прочитать данные аналитики.</p>;
  }
  const { people, team, tasks, groups, blocks } = data;
  const works = team.review.filter((w) => !id || w.employeeId === id);
  return (
    <>
      <section className="box">
        <label>
          Отчёт по сотруднику
          <select value={id} onChange={(e) => choose(e.target.value)}>
            <option value="">Вся команда</option>
            {team.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {e.position}
              </option>
            ))}
          </select>
        </label>
        <p>
          В библиотеке утверждено {blocks.filter((b) => b.approved).length} из{" "}
          {blocks.length} блоков. Маршрутов в каталоге · {team.roadmaps.length}.
        </p>
        <p>
          Сотрудников в отчёте · {people.length}. Проверено работ ·{" "}
          {works.filter((w) => w.response).length} из {works.length}.
        </p>
      </section>
      <div className="homegrid">
        <section className="box">
          <h2>Карта компетенций</h2>
          <p>
            По текущим назначениям. Единица расчёта — блок маршрута у
            сотрудника. Любая успешная попытка даёт зачёт, в знаменатель входят
            назначения хотя бы с одной оценкой. Приёмка руководителя показана
            отдельно.
          </p>
          {!tasks.length && "Нет назначенных блоков."}
          {[...groups].map(([k, g]) => (
            <Skill key={k} tasks={g} />
          ))}
        </section>
        <section className="box">
          <h2>Прогресс команды</h2>
          {people.map((p) => {
            const rows = tasks.filter((t) => t.person.id === p.id);
            return (
              <article key={p.id}>
                <Link className="textlink" to={"/mentor/employees/" + p.id}>
                  {p.name} →
                </Link>
                {!rows.length && <p>Нет назначений</p>}
                {[...new Set(rows.map((t) => t.route))].map((r) => {
                  const items = rows.filter((t) => t.route === r);
                  const next = items.find((t) => !t.passed);
                  return (
                    <p key={r.id}>
                      {r.name} · зачтено {stats(items).passed} из {items.length}
                      .{" "}
                      {next
                        ? "Следующий блок · " +
                          blockTitle(next.block?.text ?? "недоступен")
                        : "Маршрут пройден."}
                    </p>
                  );
                })}
                <small>
                  Попыток · {stats(rows).total}. Обращений ·{" "}
                  {team.support.filter((s) => s.employeeId === p.id).length}
                </small>
              </article>
            );
          })}
        </section>
      </div>
      <section className="box">
        <h2>Аналитика блоков</h2>
        <p>
          Задайте одинаковое название компетенции для связанных блоков, чтобы
          объединить их на карте команды.
        </p>
        {blocks
          .filter((b) => b.approved)
          .map((b) => {
            const s = stats(tasks.filter((t) => t.id === b.id));
            return (
              <details key={b.id}>
                <summary>
                  {b.source} · {blockTitle(b.text)}
                </summary>
                <p>
                  Успех первой попытки ·{" "}
                  {s.first
                    ? pct(s.success, s.first) +
                      " (" +
                      s.success +
                      " из " +
                      s.first +
                      ")"
                    : "Нет оценённых первых попыток"}
                  . Повторных попыток · {s.repeats}
                </p>
                {s.errors.map(([error, n]) => (
                  <p key={error}>
                    {error} × {n}
                  </p>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      nameSkill(
                        b.id,
                        String(new FormData(e.currentTarget).get("skill")),
                      );
                      set({ text: "Сохранено" });
                    } catch {
                      set({ text: "Ошибка сохранения" });
                    }
                  }}
                >
                  <label>
                    Компетенция
                    <input name="skill" defaultValue={b.skill ?? ""} />
                  </label>
                  <button className="secondary">Сохранить</button>
                </form>
              </details>
            );
          })}
        <p role="status">{notice.text}</p>
      </section>
    </>
  );
}

