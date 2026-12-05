import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from "react-router-dom";
import { card } from "../../../shared/api/practice";
import { useState, useEffect } from "react";
import { employees } from "../../../shared/api/users";
export function ServerDirectory() {
    const [version, retry] = useState(0);
    const [rows, set] = useState();
    const [error, fail] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        fail("");
        set(undefined);
        employees(controller.signal)
            .then((data) => {
            if (!controller.signal.aborted)
                set(data);
        })
            .catch((e) => {
            if (!controller.signal.aborted)
                fail(e.message);
        });
        return () => controller.abort();
    }, [version]);
    return (_jsxs("section", { className: "box server-directory", children: [_jsx("h2", { children: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0438 \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435" }), error ? (_jsx("p", { role: "alert", children: error })) : !rows ? (_jsx("p", { role: "status", children: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026" })) : rows.length ? (rows.map((p) => (_jsx(Link, { className: "row", to: card(p.id), children: p.full_name }, p.id)))) : (_jsx("p", { children: "\u041D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432." })), _jsx("button", { className: "secondary", disabled: !rows && !error, onClick: () => retry((n) => n + 1), children: error ? "Повторить запрос" : "Обновить список" })] }));
}
