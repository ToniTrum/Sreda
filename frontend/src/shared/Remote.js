import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Feedback } from "./ui";
import { useState, useEffect, useRef } from "react";
export function Remote({ load, children, }) {
    const [value, set] = useState(), [error, fail] = useState(""), [version, bump] = useState(0);
    const refresh = () => bump((v) => v + 1);
    useEffect(() => {
        let active = true;
        fail("");
        load()
            .then((v) => {
            if (active)
                set(v);
        })
            .catch((e) => {
            if (active)
                fail(e.message);
        });
        return () => {
            active = false;
        };
    }, [version]);
    return (_jsx(_Fragment, { children: error ? (_jsx(Feedback, { tone: "error", children: error })) : value === undefined ? (_jsx(Feedback, { tone: "loading", children: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026" })) : (children(value, refresh)) }));
}
export function Action({ save, label, children, }) {
    const lock = useRef(false), [busy, wait] = useState(false), [msg, set] = useState(""), [failed, setFailed] = useState(false);
    return (_jsxs("form", { onSubmit: async (e) => {
            e.preventDefault();
            if (lock.current)
                return;
            lock.current = true;
            const d = new FormData(e.currentTarget);
            wait(true);
            setFailed(false);
            set("");
            try {
                await save(d);
                set("Сохранено на сервере.");
            }
            catch (err) {
                setFailed(true);
                set(err instanceof Error ? err.message : "Ошибка сохранения");
            }
            finally {
                wait(false);
                lock.current = false;
            }
        }, children: [_jsxs("fieldset", { disabled: busy, style: { border: 0, minWidth: 0 }, children: [children, _jsx("button", { className: "primary", children: label })] }), _jsx(Feedback, { tone: failed ? "error" : busy ? "loading" : "success", children: busy ? "Сохранение…" : msg })] }));
}
