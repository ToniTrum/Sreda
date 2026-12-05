import { Link } from "react-router-dom";
import { card } from "../../../shared/api/practice";
import { useState, useEffect } from "react";
import { employees, type ServerEmployee } from "../../../shared/api/users";
export function ServerDirectory() {
  const [version, retry] = useState(0);
  const [rows, set] = useState<ServerEmployee[]>();
  const [error, fail] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    set(undefined);
    employees(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) set(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message);
      });
    return () => controller.abort();
  }, [version]);
  return (
    <section className="box server-directory">
      <h2>Сотрудники на сервере</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : !rows ? (
        <p role="status">Загрузка…</p>
      ) : rows.length ? (
        rows.map((p) => (
          <Link className="row" key={p.id} to={card(p.id)}>
            {p.full_name}
          </Link>
        ))
      ) : (
        <p>На сервере пока нет сотрудников.</p>
      )}
      <button
        className="secondary"
        disabled={!rows && !error}
        onClick={() => retry((n) => n + 1)}
      >
        {error ? "Повторить запрос" : "Обновить список"}
      </button>
    </section>
  );
}
