import { useState, useEffect, useRef, type ReactNode } from "react";
export function Remote<T>({
  load,
  children,
}: {
  load: () => Promise<T>;
  children: (value: T, refresh: () => void) => ReactNode;
}) {
  const [value, set] = useState<T>(),
    [error, fail] = useState(""),
    [version, bump] = useState(0);
  const refresh = () => bump((v) => v + 1);
  useEffect(() => {
    let active = true;
    fail("");
    load()
      .then((v) => {
        if (active) set(v);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [version]);
  return (
    <>
      {error ? (
        <p role="alert">{error}</p>
      ) : value === undefined ? (
        <p>Загрузка…</p>
      ) : (
        children(value, refresh)
      )}
      <button className="secondary" onClick={refresh}>
        Обновить с сервера
      </button>
    </>
  );
}
export function Action({
  save,
  label,
  children,
}: {
  save: (d: FormData) => Promise<void>;
  label: string;
  children?: ReactNode;
}) {
  const lock = useRef(false),
    [busy, wait] = useState(false),
    [msg, set] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (lock.current) return;
        lock.current = true;
        const d = new FormData(e.currentTarget);
        wait(true);
        set("");
        try {
          await save(d);
          set("Сохранено на сервере.");
        } catch (err) {
          set(err instanceof Error ? err.message : "Ошибка сохранения");
        } finally {
          wait(false);
          lock.current = false;
        }
      }}
    >
      <fieldset disabled={busy} style={{ border: 0, minWidth: 0 }}>
        {children}
        <button className="primary">{label}</button>
      </fieldset>
      <p role="status">{msg}</p>
    </form>
  );
}
