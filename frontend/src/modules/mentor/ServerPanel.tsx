import { blockTitle } from "../../shared/library";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Remote, Action } from "../../shared/Remote";
import { list } from "../../shared/localLibrary";
import { users, blocks, card } from "../../shared/api/practice";
import {
  positions,
  materials,
  staff,
  importText,
  field,
  portal,
  post,
  assign,
  template,
  reports,
  tickets,
} from "../../shared/api/platform";
function Select({
  rows,
  name,
  label,
  optional = false,
}: {
  rows: { id: string; title: string }[];
  name: string;
  label: string;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      <select required={!optional} name={name}>
        <option value="">Выберите</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </select>
    </label>
  );
}
function Directory() {
  return (
    <Remote load={() => Promise.all([positions(), staff()])}>
      {([jobs, people], refresh) => (
        <>
          <details>
            <summary>Добавить должность</summary>
            <Action
              label="Создать должность"
              save={async (d) => {
                await post("positions", {
                  id: crypto.randomUUID(),
                  title: field(d, "title"),
                  department: field(d, "department"),
                });
                refresh();
              }}
            >
              <label>
                Название
                <input name="title" required />
              </label>
              <label>
                Отдел
                <input name="department" required />
              </label>
            </Action>
          </details>
          <details>
            <summary>Добавить пользователя</summary>
            <Action
              label="Создать пользователя"
              save={async (d) => {
                await post("users", {
                  id: crypto.randomUUID(),
                  role: field(d, "role"),
                  full_name: field(d, "name"),
                  position_id: d.get("job") || null,
                  mentor_id: d.get("mentor") || null,
                });
                refresh();
              }}
            >
              <label>
                Имя
                <input required name="name" />
              </label>
              <label>
                Роль
                <select name="role">
                  <option value="employee">Сотрудник</option>
                  <option value="mentor">Наставник</option>
                  <option value="manager">Руководитель</option>
                </select>
              </label>
              <Select optional rows={jobs} label="Должность" name="job" />
              <Select
                optional
                rows={people
                  .filter((p) => p.role !== "employee")
                  .map((p) => ({ id: p.id, title: p.full_name }))}
                label="Наставник"
                name="mentor"
              />
            </Action>
          </details>
          {people
            .filter((p) => p.role === "employee")
            .map((p) => (
              <article key={p.id}>
                <Link className="row" to={card(p.id)}>
                  {p.full_name} · карточка →
                </Link>
                <Link className="textlink" to={portal(p.id)}>
                  Открыть кабинет сотрудника
                </Link>
              </article>
            ))}
        </>
      )}
    </Remote>
  );
}
function Builder() {
  const [ids, set] = useState<string[]>([]);
  const [position, choose] = useState("");
  return (
    <Remote
      load={() =>
        Promise.all([
          positions(),
          users(),
          blocks(),
          Promise.resolve().then(list),
        ])
      }
    >
      {([jobs, people, shared, local]) => {
        const catalog = new Map(
          shared.map((b) => [
            b.id,
            { id: b.id, title: b.module_title + " · " + b.title },
          ]),
        );
        for (const m of local)
          for (const b of m.blocks) {
            if (b.approved && !catalog.has(b.id))
              catalog.set(b.id, {
                id: b.id,
                title: m.title + " · " + blockTitle(b.text),
              });
          }
        const choices = Array.from(catalog.values());
        const eligible = people.filter(
          (p) => position && p.position_id === position,
        );
        async function ensure(selected: string[]) {
          const pending = selected.filter(
            (id) => !shared.some((b) => b.id === id),
          );
          const latest = list();
          if (
            pending.some(
              (id) =>
                !latest.some((m) =>
                  m.blocks.some((b) => b.id === id && b.approved),
                ),
            )
          )
            throw Error("Блок изменился. Обновите список.");
          for (const m of latest) {
            if (m.blocks.some((b) => pending.includes(b.id)))
              await importText(m, pending);
          }
        }
        return (
          <>
            <p>
              Выберите блоки библиотеки. При сохранении маршрута или кейса
              исходный текст материала и выбранные блоки станут доступны
              команде. Медиа пока доступны на устройстве автора.
            </p>
            <details>
              <summary>Создать рабочий кейс для блока</summary>
              <Action
                label="Создать кейс"
                save={async (d) => {
                  const suppliers = field(d, "offers")
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((name, i) => ({ id: String(i + 1), name }));
                  const selected = field(d, "selected");
                  if (
                    suppliers.length < 2 ||
                    !suppliers.some((s) => s.id === selected)
                  )
                    throw Error(
                      "Укажите минимум два предложения и номер ожидаемого.",
                    );
                  await ensure([field(d, "block")]);
                  await post("tasks", {
                    id: crypto.randomUUID(),
                    block_id: field(d, "block"),
                    task_type: "case",
                    question: field(d, "question"),
                    competency_id: field(d, "skill"),
                    criteria: field(d, "criteria")
                      .split("\n")
                      .filter((s) => s.trim()),
                    payload: { suppliers },
                    reference_answer: { selected },
                  });
                }}
              >
                <Select rows={choices} name="block" label="Блок" />
                <label>
                  Рабочая ситуация
                  <textarea required name="question" />
                </label>
                <label>
                  Предложения с условиями по строкам
                  <textarea required name="offers" />
                </label>
                <label>
                  Номер ожидаемого предложения
                  <input type="number" min="1" name="selected" required />
                </label>
                <label>
                  Компетенция
                  <input name="skill" required />
                </label>
                <label>
                  Критерии по строкам
                  <textarea name="criteria" required />
                </label>
              </Action>
            </details>
            <label>
              Должность
              <select
                value={position}
                onChange={(e) => {
                  choose(e.target.value);
                  set([]);
                }}
              >
                <option value="">Выберите должность</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </label>
            <h3>Программа для должности</h3>
            <Action
              key={"template" + position}
              label="Сохранить шаблон"
              save={async (d) => {
                if (!ids.length) throw Error("Добавьте блок");
                if (!position) throw Error("Выберите должность.");
                await ensure(ids);
                await template(position, ids);
                set([]);
              }}
            >
              <label>
                Блок
                <select
                  value=""
                  onChange={(e) => set([...ids, e.target.value])}
                >
                  <option disabled value="">
                    Добавить в конец
                  </option>
                  {choices
                    .filter((b) => !ids.includes(b.id))
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                </select>
              </label>
              <ol>
                {ids.map((id) => (
                  <li key={id}>
                    {choices.find((b) => b.id === id)?.title}{" "}
                    <button
                      type="button"
                      onClick={() => set(ids.filter((k) => k !== id))}
                    >
                      Убрать
                    </button>
                  </li>
                ))}
              </ol>
              <label>
                <input required type="checkbox" /> Заменить шаблон выбранной
                должности
              </label>
            </Action>
            <h3>Назначение сотруднику</h3>
            {position && !eligible.length && (
              <p>
                На этой должности пока нет сотрудников.{" "}
                <Link to="/mentor/employees">Открыть команду →</Link>
              </p>
            )}
            <Action
              key={"assign" + position}
              label="Назначить шаблон"
              save={async (d) => {
                if (ids.length)
                  throw Error("Сначала сохраните выбранные блоки.");
                await assign(field(d, "person"), position);
              }}
            >
              <Select
                rows={eligible.map((p) => ({ id: p.id, title: p.full_name }))}
                label="Сотрудник"
                name="person"
              />
              <label>
                <input required type="checkbox" /> Заменить назначенные этапы
                сотрудника и сбросить их прогресс
              </label>
            </Action>
          </>
        );
      }}
    </Remote>
  );
}
function Inbox() {
  const [filter, set] = useState("");
  return (
    <Remote load={() => tickets()}>
      {(rows, refresh) => (
        <>
          <label>
            Статус
            <select value={filter} onChange={(e) => set(e.target.value)}>
              <option value="">Все</option>
              <option value="open">Открытые</option>
              <option value="closed">Закрытые</option>
            </select>
          </label>
          {rows
            .filter(
              (t) => !filter || (t.status === "open") === (filter === "open"),
            )
            .map((t) => (
              <details key={t.id}>
                <summary>
                  {t.employee_name} · {t.question}
                </summary>
                <p>
                  {t.assignee_name} · {t.escalation_reason}
                </p>
                {t.answer || (
                  <>
                    <Action
                      label="Ответить"
                      save={async (d) => {
                        await post("support-requests/" + t.id + "/reply", {
                          answer: field(d, "answer"),
                          save_to_kb: d.has("kb"),
                        });
                        refresh();
                      }}
                    >
                      <label>
                        Ответ
                        <textarea name="answer" required />
                      </label>
                      <label>
                        <input type="checkbox" name="kb" /> Одобрить для базы
                        знаний
                      </label>
                    </Action>
                    <Action
                      label="Передать заместителю"
                      save={async () => {
                        await post(
                          "support-requests/" + t.id + "/escalate",
                          {},
                        );
                        refresh();
                      }}
                    />
                  </>
                )}
              </details>
            ))}
        </>
      )}
    </Remote>
  );
}
function Summary() {
  return (
    <Remote load={() => Promise.all([reports(), tickets()])}>
      {([people, q]) => (
        <>
          <Link className="row" to="/mentor/support">
            Открытые обращения · {q.filter((t) => t.status === "open").length}
          </Link>
          <Link className="row" to="/mentor/review">
            Попытки на проверке ·{" "}
            {
              people
                .flatMap((p) => p.attempts)
                .filter((a) => !a.manager_verified).length
            }
          </Link>
          {people.map((p) => (
            <details key={p.employee_id}>
              <summary>
                {p.full_name} ·{" "}
                {p.total_steps
                  ? p.completed_steps + " из " + p.total_steps
                  : "Нет назначения"}
              </summary>
              {!p.competencies.length && <p>Нет оценок</p>}
              {p.competencies.map((c) => (
                <p key={c.competency_id}>
                  {c.competency_id} ·{" "}
                  {c.attempts_count
                    ? "лучший балл " + c.best_score
                    : "Нет попыток"}
                </p>
              ))}
              <Link to={card(p.employee_id)}>К результатам →</Link>
            </details>
          ))}
        </>
      )}
    </Remote>
  );
}
export function ServerPanel({ section }: { section: string }) {
  const views: Record<string, React.ReactNode> = {
    "": <Summary />,
    analytics: <Summary />,
    employees: <Directory />,
    support: <Inbox />,
    roadmaps: <Builder />,
    library: (
      <Remote load={materials}>
        {(rows) =>
          rows.map((m) => (
            <details key={m.id}>
              <summary>{m.title}</summary>
              <p style={{ whiteSpace: "pre-line" }}>{m.raw_text}</p>
            </details>
          ))
        }
      </Remote>
    ),
  };
  return views[section] ? (
    <>
      <section className="box">
        <h2>
          {section === "employees"
            ? "Команда"
            : section === "roadmaps"
              ? "Маршрут по должности"
              : "Данные сервера"}
        </h2>
        {views[section]}
      </section>
    </>
  ) : null;
}

