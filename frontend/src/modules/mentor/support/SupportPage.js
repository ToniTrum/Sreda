import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSupport } from "../../../shared/hooks/useSupport";
import { status, statuses, resolve } from "../../../shared/api/support";
export function SupportPage() {
    const { id } = useParams();
    const [params, set] = useSearchParams();
    const filter = params.get("status") ?? "";
    const { team, message, submit } = useSupport();
    if (!team)
        return _jsx("p", { role: "alert", children: message });
    const name = (id) => {
        const e = team.employees.find((x) => x.id === id);
        return e ? e.name + " · " + e.position : "Сотрудник недоступен";
    };
    const base = "/mentor/support";
    const search = filter ? "?" + params.toString() : "";
    const list = team.support.filter((q) => !filter || filter === status(q));
    if (!id)
        return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041E\u0447\u0435\u0440\u0435\u0434\u044C \u0432\u043E\u043F\u0440\u043E\u0441\u043E\u0432" }), _jsx(Link, { className: "textlink", target: "_blank", to: "/employee/support", children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0444\u043E\u0440\u043C\u0443 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430 \u2197" }), _jsxs("label", { children: ["\u0421\u0442\u0430\u0442\u0443\u0441", _jsxs("select", { value: filter, onChange: (e) => set(e.target.value ? { status: e.target.value } : {}), children: [_jsx("option", { value: "", children: "\u0412\u0441\u0435" }), statuses.map((s) => (_jsx("option", { children: s }, s)))] })] }), _jsxs("p", { children: ["\u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0439 \u00B7 ", list.length] }), !list.length && "В этой очереди пока нет вопросов.", list.map((q) => (_jsx(Link, { className: "row", to: base + "/" + encodeURIComponent(q.id) + search, children: _jsxs("span", { children: [_jsxs("small", { children: [status(q), " \u00B7 ", name(q.employeeId)] }), _jsx("br", {}), q.text] }) }, q.id)))] }));
    const q = team.support.find((x) => x.id === id);
    const back = _jsx(Link, { to: base + search, children: "\u2190 \u041A \u043E\u0447\u0435\u0440\u0435\u0434\u0438" });
    if (!q)
        return (_jsxs(_Fragment, { children: [back, _jsx("p", { children: "\u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E." })] }));
    return (_jsxs(_Fragment, { children: [back, _jsxs("div", { className: "homegrid", children: [_jsxs("section", { className: "box", children: [_jsxs("small", { children: [status(q), " \u00B7 ", name(q.employeeId)] }), _jsx("h2", { children: q.text }), q.created && _jsx("time", { children: new Date(q.created).toLocaleString() }), _jsx("dl", { children: [
                                    ["Урок или задание", q.lesson],
                                    ["Предыдущие ответы Пикса", q.assistant],
                                    ["Источники", q.sources],
                                    ["Ответственный", q.owner || "Наставник"],
                                ].map(([k, v]) => (_jsxs("div", { children: [_jsx("dt", { children: _jsx("strong", { children: k }) }), _jsx("dd", { style: { whiteSpace: "pre-wrap" }, children: v || "Нет данных" })] }, k))) }), q.transfers?.map((t, i) => (_jsxs("p", { children: ["\u041F\u0435\u0440\u0435\u0434\u0430\u043D\u043E \u00B7 ", t.owner, " \u00B7 ", new Date(t.date).toLocaleString()] }, i)))] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041E\u0442\u0432\u0435\u0442 \u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A\u0430" }), q.response ? (_jsxs(_Fragment, { children: [_jsx("p", { style: { whiteSpace: "pre-wrap" }, children: q.response }), q.answered && (_jsx("small", { children: new Date(q.answered).toLocaleString() }))] })) : (_jsxs(_Fragment, { children: [_jsxs("form", { onSubmit: (e) => submit(e, (get) => resolve(q, "answer", get("answer"))), children: [_jsxs("label", { children: ["\u041E\u0442\u0432\u0435\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0443", _jsx("textarea", { required: true, name: "answer" })] }), _jsx("button", { className: "primary", children: "\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u0438 \u0437\u0430\u043A\u0440\u044B\u0442\u044C" })] }), _jsxs("details", { children: [_jsx("summary", { children: "\u041F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435" }), _jsxs("form", { onSubmit: (e) => submit(e, (get) => resolve(q, "transfer", get("owner"))), children: [_jsxs("label", { children: ["\u041D\u043E\u0432\u044B\u0439 \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439", _jsx("input", { required: true, name: "owner" })] }), _jsx("button", { className: "secondary", children: "\u041F\u0435\u0440\u0435\u0434\u0430\u0442\u044C" })] })] })] })), _jsx("p", { role: "status", children: message })] })] })] }));
}
