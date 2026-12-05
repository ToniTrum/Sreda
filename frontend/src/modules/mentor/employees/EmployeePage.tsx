import {Attachment} from "../../../shared/Attachment";
import { AcceptanceCard } from "../review/FinalPage";
import { EmployeeHeader } from "./EmployeeHeader";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { profile, importAttempts } from "../../../shared/api/employee";
const statuses = {
  passed: "Зачтено",
  retry: "На доработку",
  pending: "На проверке",
};
export function EmployeePage() {
  const { id = "" } = useParams();
  const [message, set] = useState({ text: "" });
  let data;
  try {
    data = profile(id);
  } catch {
    return <p role="alert">Ошибка чтения карточки.</p>;
  }
  const { person, routes, attempts, blocks, reviews, all } = data;
  const back = <Link to="/mentor/employees">← Сотрудники</Link>;
  if (!person)
    return (
      <section className="box">
        {back}
        <p>Сотрудник не найден.</p>
      </section>
    );
  const label = (key: string) =>
    blocks.find((b) => b.id === key)?.text ?? "Блок недоступен";
  const done = (route: string, block: string) =>
    attempts.some(
      (a) =>
        a.roadmapId === route && a.blockId === block && a.status === "passed",
    );
  function download() {
    const rows = routes.flatMap((r) =>
      r.blocks.map((blockId) => ({
        id: crypto.randomUUID(),
        roadmapId: r.id,
        blockId,
        blockTitle: label(blockId),
        routeTitle: r.name,
        date: new Date().toISOString(),
        status: "pending",
        answer: "",
        error: "",
        feedback: "",
      })),
    );
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ employeeId: id, attempts: rows }, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "attempts.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      {back}
      <EmployeeHeader key={person.id} person={person} />
      <AcceptanceCard id={person.id} />
      <div className="homegrid">
        <section className="box">
          <h2>Назначения и прогресс</h2>
          {!routes.length && (
            <p>
              Маршрут пока не назначен.{" "}
              <Link className="textlink" to="/mentor/roadmaps">
                К конструктору →
              </Link>
            </p>
          )}
          {routes.map((r) => {
            const count = r.blocks.filter((k) => done(r.id, k)).length;
            return (
              <article key={r.id}>
                <details>
                  <summary>
                    {r.name} · {r.position}
                  </summary>
                  <ol>
                    {r.blocks.map((k) => (
                      <li key={k}>
                        {blocks.filter(b=>b.id===k).map(b=>b.file && <Attachment key={b.id} id={b.materialId} file={b.file}/>)}{label(k)} ·{" "}
                        {done(r.id, k)
                          ? "Зачтено"
                          : (statuses[
                              attempts
                                .filter(
                                  (a) =>
                                    a.roadmapId === r.id && a.blockId === k,
                                )
                                .at(-1)?.status!
                            ] ?? "Нет попыток")}
                      </li>
                    ))}
                  </ol>
                </details>
                <p>
                  Зачтено блоков · {count} из {r.blocks.length}
                </p>
                <progress
                  aria-label={r.name}
                  value={count}
                  max={r.blocks.length || 1}
                />
              </article>
            );
          })}
          {routes.length > 0 && (
            <details>
              <summary>Загрузить историю из JSON</summary>
              <p>
                Оставьте нужные записи, заполните ответ (answer) и дату (date).
                Статусы — passed (зачтено), retry (доработка), pending (на
                проверке). Для повторной попытки задайте новый id.
              </p>
              <button className="secondary" onClick={download}>
                Скачать шаблон
              </button>
              <label>
                Файл попыток
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      importAttempts(id, await file.text());
                      set({ text: "История сохранена." });
                    } catch (err) {
                      set({
                        text:
                          err instanceof Error ? err.message : "Ошибка импорта",
                      });
                    }
                  }}
                />
              </label>
              <p role="status">{message.text}</p>
            </details>
          )}
        </section>
        <section className="box">
          <h2>Проверка практики</h2>
          {!reviews.length && "Работ пока нет."}
          {reviews.map((r) => (
            <article key={r.id}>
              <Link className="textlink" to={"/mentor/review/" + r.id}>
                {r.text} →
              </Link>
              <p>{r.response || "На проверке"}</p>
            </article>
          ))}
        </section>
      </div>
      <section className="box">
        <h2>История попыток</h2>
        {!attempts.length && "Попыток пока нет."}
        {attempts.map((a, i) => (
          <article
            key={a.id}
            id={"attempt-" + encodeURIComponent(a.id)}
            ref={(node) => {
              if (node && location.hash.slice(1) === node.id)
                node.scrollIntoView();
            }}
          >
            <h3>
              Попытка {i + 1} · {statuses[a.status]}
            </h3>
            <time dateTime={a.date}>
              {new Date(a.date).toLocaleString("ru-RU")}
            </time>
            <p>
              {all.find((r) => r.id === a.roadmapId)?.name ?? "Прежний маршрут"}{" "}
              · {label(a.blockId)}
            </p>
            <p>Ответ · {a.answer}</p>
            {a.error && <p>Ошибка · {a.error}</p>}
            {a.feedback && <p>Комментарий · {a.feedback}</p>}
          </article>
        ))}
      </section>
    </>
  );
}

