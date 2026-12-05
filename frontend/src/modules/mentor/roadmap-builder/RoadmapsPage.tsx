import {blockTitle} from "../../../shared/library";
import { useState } from "react";
import { Link } from "react-router-dom";
import { catalog, saveRoute } from "../../../shared/api/roadmaps";
import type { Roadmap } from "../../../shared/team";

const empty = (): Roadmap => ({
  id: crypto.randomUUID(),
  name: "",
  position: "",
  blocks: [],
});
export function RoadmapsPage() {
  const [original, setOriginal] = useState<Roadmap>();
  const [draft, set] = useState(empty);
  const [message, notify] = useState("");
  let data;
  try {
    data = catalog();
  } catch {
    return <p role="alert">Не удалось прочитать библиотеку или назначения.</p>;
  }
  const { roadmaps, positions, blocks } = data;
  const dirty = original
    ? JSON.stringify(original) !== JSON.stringify(draft)
    : Boolean(draft.name || draft.position || draft.blocks.length);
  const label = (id: string) =>
    blockTitle(blocks.find((b) => b.id === id)?.text ?? "Недоступный блок");
  function edit(route?: Roadmap) {
    setOriginal(route);
    set(route ?? empty());
    notify("");
  }
  function change(patch: Partial<Roadmap>) {
    set({ ...draft, ...patch });
    notify("");
  }
  function move(i: number, j: number) {
    const order = [...draft.blocks];
    [order[i], order[j]] = [order[j], order[i]];
    change({ blocks: order });
  }
  return (
    <div className="homegrid">
      <form
        className="box"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            saveRoute(draft, original);
            edit();
            notify("Маршрут сохранён.");
          } catch (error) {
            notify(
              error instanceof Error ? error.message : "Ошибка сохранения",
            );
          }
        }}
      >
        <h2>{original ? "Редактирование маршрута" : "Новый маршрут"}</h2>
        <label>
          Название
          <input
            required
            value={draft.name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </label>
        <label>
          Должность
          <input
            list="positions"
            required
            value={draft.position}
            onChange={(e) => change({ position: e.target.value })}
          />
        </label>
        <datalist id="positions">
          {positions.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <p className="small">
          После сохранения маршрут появится у всех сотрудников указанной
          должности.
        </p>
        <label>
          Добавить блок
          <select
            value=""
            onChange={(e) =>
              change({ blocks: [...draft.blocks, e.target.value] })
            }
          >
            <option value="" disabled>
              Выберите утверждённый блок
            </option>
            {blocks
              .filter((b) => !draft.blocks.includes(b.id))
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.source} · {blockTitle(b.text)}
                </option>
              ))}
          </select>
        </label>
        {!blocks.length && (
          <Link to="/mentor/library">Утвердите блоки в библиотеке →</Link>
        )}
        <ol>
          {draft.blocks.map((id, i) => (
            <li key={id}>
              {label(id)}
              <div>
                <button
                  type="button"
                  aria-label={"Выше, блок " + (i + 1)}
                  className="iconbutton"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={"Ниже, блок " + (i + 1)}
                  className="iconbutton"
                  disabled={i === draft.blocks.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    change({ blocks: draft.blocks.filter((_, k) => i !== k) })
                  }
                >
                  Убрать
                </button>
              </div>
            </li>
          ))}
        </ol>
        <div className="actions">
          <button className="primary" disabled={!dirty || !draft.blocks.length}>
            {original ? "Сохранить изменения" : "Назначить по должности"}
          </button>
          {(original || dirty) && (
            <button type="button" onClick={() => edit()}>
              Отменить
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </form>
      <section className="box">
        <h2>Назначения</h2>
        {!roadmaps.length && "Маршрутов пока нет."}
        {roadmaps.map((r) => (
          <article key={r.id}>
            <details>
              <summary>
                {r.name} · {r.position}
              </summary>
              <ol>
                {r.blocks.map((id) => (
                  <li key={id}>{label(id)}</li>
                ))}
              </ol>
            </details>
            <button
              className="textlink"
              disabled={dirty}
              onClick={() => edit(r)}
            >
              Редактировать
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}

