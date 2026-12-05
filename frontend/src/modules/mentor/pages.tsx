import { EmployeeAvatar } from "./employees/EmployeeHeader";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { list } from "../../shared/localLibrary";
import { loadTeam, update, type Team } from "../../shared/team";

export function Workspace({ page }: { page: string }) {
  const { id } = useParams();
  const [error, setError] = useState("");
  const [, refresh] = useState(0);
  let team, materials;
  try {
    team = loadTeam();
    materials = list();
  } catch {
    return <p role="alert">Не удалось прочитать локальные данные кабинета.</p>;
  }
  const blocks = materials.flatMap((m) => m.blocks);
  const approved = blocks.filter((b) => b.approved);

  function submit(
    event: FormEvent<HTMLFormElement>,
    change: (team: Team, read: (key: string) => string) => void,
  ) {
    event.preventDefault();
    const form = event.currentTarget,
      data = new FormData(form);
    try {
      update((t) =>
        change(t, (key) => {
          const value = String(data.get(key) ?? "").trim();
          if (!value) throw Error("Заполните все поля");
          return value;
        }),
      );
      form.reset();
      refresh((n) => n + 1);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  }
  const alert = error && <p role="alert">{error}</p>;
  if (page === "employees") {
    return (
      <div className="homegrid">
        <form
          className="box"
          onSubmit={(e) =>
            submit(e, (t, read) => {
              const item = {
                id: crypto.randomUUID(),
                name: read("name"),
                position: read("position"),
              };
              t.employees.push(item);
            })
          }
        >
          <h2>Добавить в браузере</h2>
          <label>
            Фио
            <input name="name" required />
          </label>
          <label>
            Должность
            <input name="position" required />
          </label>
          {alert}
          <button className="primary">Добавить</button>
        </form>
        <section className="box">
          <h2>Команда в браузере</h2>
          {team.employees.length
            ? team.employees.map((x) => (
                <Link
                  className="row"
                  key={x.id}
                  to={"/mentor/employees/" + x.id}
                >
                  <EmployeeAvatar person={x} /> {x.name} · {x.position} →
                </Link>
              ))
            : "Сотрудников пока нет."}
        </section>
      </div>
    );
  }
  if (page === "support" || page === "review") {
    const kind = page;
    const review = kind === "review";
    const entries = team[kind].filter((x) => !id || x.id === id);
    return (
      <section className="box">
        <h2>{review ? "Работы сотрудников" : "Вопросы команды"}</h2>
        {!entries.length &&
          (id
            ? review
              ? "Работа не найдена."
              : "Обращение не найдено."
            : review
              ? "Работ на проверку пока нет."
              : "Обращений пока нет.")}
        {alert}
        {entries.map((x) => (
          <article key={x.id}>
            <h3>{team.employees.find((p) => p.id === x.employeeId)?.name}</h3>
            <p>{x.text}</p>
            {x.response ? (
              <p>{x.response}</p>
            ) : review && !id ? (
              <Link className="row" to={"/mentor/review/" + x.id}>
                Проверить →
              </Link>
            ) : (
              <form
                onSubmit={(e) =>
                  submit(e, (t, read) => {
                    const entry = t[kind].find((v) => v.id === x.id);
                    if (!entry || entry.response)
                      throw Error("Обновите страницу");
                    entry.response =
                      (review ? read("decision") + " · " : "") +
                      read("response");
                  })
                }
              >
                {review && (
                  <label>
                    Решение
                    <select name="decision">
                      <option>Принято</option>
                      <option>На доработку</option>
                    </select>
                  </label>
                )}
                <label>
                  {review ? "Комментарий" : "Ответ"}
                  <textarea name="response" required />
                </label>
                <button className="primary">Сохранить</button>
              </form>
            )}
          </article>
        ))}
      </section>
    );
  }
  return (
    <div className="homegrid">
      <section className="box">
        <h2>Подготовка обучения</h2>
        <p className="row">
          Утверждено блоков · {approved.length} из {blocks.length}
        </p>
        <p className="row">Маршрутов · {team.roadmaps.length}</p>
        <p className="row">Сотрудников · {team.employees.length}</p>
      </section>
      <section className="box yellow">
        <h2>Практика</h2>
        {team.review.length
          ? "Проверено работ · " +
            team.review.filter((x) => x.response).length +
            " из " +
            team.review.length
          : "Пока нет результатов сотрудников."}
      </section>
    </div>
  );
}

