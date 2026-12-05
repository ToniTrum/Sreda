import { Feedback } from "./ui";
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
        <Feedback tone="error">{error}</Feedback>
      ) : value === undefined ? (
        <Feedback tone="loading">Загрузка…</Feedback>
      ) : (
        children(value, refresh)
      )}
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
    [msg, set] = useState(""),
    [failed, setFailed] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (lock.current) return;
        lock.current = true;
        const d = new FormData(e.currentTarget);
        wait(true);
        setFailed(false);
        set("");
        try {
          await save(d);
          set("Сохранено на сервере.");
        } catch (err) {
          setFailed(true);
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
      <Feedback tone={failed ? "error" : busy ? "loading" : "success"}>{busy ? "Сохранение…" : msg}</Feedback>
    </form>
  );
}
