import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Link, useParams } from "react-router-dom";
import { Remote, Action } from "../../shared/Remote";
import { roadmap, tickets, summary, field, post, } from "../../shared/api/platform";
import { enc, verdicts } from "../../shared/api/practice";
export function EmployeeRoute() {
    const { id = "" } = useParams();
    return (_jsx("main", { className: "main", children: _jsx(Remote, { load: () => Promise.all([summary(id), roadmap(id), tickets(id)]), children: ([p, r, q], refresh) => (_jsxs(_Fragment, { children: [_jsx("h1", { children: p.full_name }), _jsxs("p", { children: [verdicts[p.readiness_verdict], " \u00B7 ", p.readiness_comment] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041C\u043E\u0439 \u043C\u0430\u0440\u0448\u0440\u0443\u0442" }), _jsxs("p", { children: ["\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E ", p.completed_steps, " \u0438\u0437 ", p.total_steps] }), !r.steps.length && "Маршрут пока не назначен.", r.steps.map((s) => s.status === "locked" ? (_jsxs("p", { children: [s.block_title, " \u00B7 \u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D"] }, s.block_id)) : (_jsxs(Link, { className: "row", to: "/employee/practice/" +
                                    enc(s.block_id) +
                                    "?employee=" +
                                    enc(id), children: [s.block_title, " \u00B7", " ", s.status === "completed" ? "Завершён" : "Открыть", " \u2192"] }, s.block_id)))] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F" }), _jsxs(Action, { label: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u043E\u043F\u0440\u043E\u0441", save: async (d) => {
                                    await post("support-requests", {
                                        employee_id: id,
                                        question: field(d, "question"),
                                        block_id: d.get("block") || null,
                                    });
                                    refresh();
                                }, children: [_jsxs("label", { children: ["\u0411\u043B\u043E\u043A", _jsxs("select", { name: "block", children: [_jsx("option", { value: "", children: "\u041E\u0431\u0449\u0438\u0439 \u0432\u043E\u043F\u0440\u043E\u0441" }), r.steps.map((s) => (_jsx("option", { value: s.block_id, children: s.block_title }, s.block_id)))] })] }), _jsxs("label", { children: ["\u0412\u043E\u043F\u0440\u043E\u0441", _jsx("textarea", { required: true, name: "question" })] })] }), q.map((t) => (_jsxs("article", { children: [_jsx("h3", { children: t.question }), _jsxs("p", { children: [t.assignee_name, " \u00B7 ", t.answer || "Ожидает ответа"] })] }, t.id)))] })] })) }, id) }));
}
