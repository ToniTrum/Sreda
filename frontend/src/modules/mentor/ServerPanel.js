import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { TeamDirectory } from "../../shared/ui/TeamDirectory";
import { getColleagues } from "../../shared/api/employeeWorkspace";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Remote, Action } from "../../shared/Remote";
import { users, blocks, card } from "../../shared/api/practice";
import { positions, materials, field, portal, post, assign, template, reports, tickets, } from "../../shared/api/platform";
function Select({ rows, name, label, optional = false, }) {
    return (_jsxs("label", { children: [label, _jsxs("select", { required: !optional, name: name, children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435" }), rows.map((r) => (_jsx("option", { value: r.id, children: r.title }, r.id)))] })] }));
}
function Directory() {
    return (_jsx(Remote, { load: () => Promise.all([positions(), getColleagues()]), children: ([jobs, people], refresh) => (_jsxs(_Fragment, { children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041A\u043E\u043C\u0430\u043D\u0434\u0430" }), _jsxs("details", { children: [_jsx("summary", { children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C" }), _jsxs(Action, { label: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", save: async (d) => {
                                        await post("positions", {
                                            id: crypto.randomUUID(),
                                            title: field(d, "title"),
                                            department: field(d, "department"),
                                        });
                                        refresh();
                                    }, children: [_jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435", _jsx("input", { name: "title", required: true })] }), _jsxs("label", { children: ["\u041E\u0442\u0434\u0435\u043B", _jsx("input", { name: "department", required: true })] })] })] }), _jsxs("details", { children: [_jsx("summary", { children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F" }), _jsxs(Action, { label: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F", save: async (d) => {
                                        await post("users", {
                                            id: crypto.randomUUID(),
                                            role: field(d, "role"),
                                            full_name: field(d, "name"),
                                            position_id: d.get("job") || null,
                                            mentor_id: d.get("mentor") || null,
                                        });
                                        refresh();
                                    }, children: [_jsxs("label", { children: ["\u0418\u043C\u044F", _jsx("input", { required: true, name: "name" })] }), _jsxs("label", { children: ["\u0420\u043E\u043B\u044C", _jsxs("select", { name: "role", children: [_jsx("option", { value: "employee", children: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A" }), _jsx("option", { value: "mentor", children: "\u041D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A" }), _jsx("option", { value: "manager", children: "\u0420\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C" })] })] }), _jsx(Select, { optional: true, rows: jobs, label: "\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", name: "job" }), _jsx(Select, { optional: true, rows: people
                                                .filter((p) => p.role !== "employee")
                                                .map((p) => ({ id: p.id, title: p.full_name })), label: "\u041D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A", name: "mentor" })] })] }), _jsx("button", { className: "secondary", onClick: refresh, children: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043F\u0438\u0441\u043E\u043A" })] }), _jsx(TeamDirectory, { colleagues: people.filter(p => p.role === "employee"), actions: p => (_jsxs("div", { className: "actions", children: [_jsx(Link, { className: "textlink", to: card(p.id), children: "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430" }), _jsx(Link, { className: "textlink", to: portal(p.id), children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0430\u0431\u0438\u043D\u0435\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430" })] })) })] })) }));
}
function Builder() {
    const [ids, set] = useState([]);
    const [position, choose] = useState("");
    return (_jsx(Remote, { load: () => Promise.all([
            positions(),
            users(),
            blocks(),
        ]), children: ([jobs, people, shared]) => {
            const catalog = new Map(shared.map((b) => [
                b.id,
                { id: b.id, title: b.module_title + " · " + b.title },
            ]));
            const choices = Array.from(catalog.values());
            const eligible = people.filter((p) => position && p.position_id === position);
            return (_jsxs(_Fragment, { children: [_jsx("p", { children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0438, \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u0438 \u043D\u0430\u0437\u043D\u0430\u0447\u044C\u0442\u0435 \u0435\u0433\u043E \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0443." }), _jsxs("details", { children: [_jsx("summary", { children: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0440\u0430\u0431\u043E\u0447\u0438\u0439 \u043A\u0435\u0439\u0441 \u0434\u043B\u044F \u0431\u043B\u043E\u043A\u0430" }), _jsxs(Action, { label: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043A\u0435\u0439\u0441", save: async (d) => {
                                    const suppliers = field(d, "offers")
                                        .split("\n")
                                        .map((s) => s.trim())
                                        .filter(Boolean)
                                        .map((name, i) => ({ id: String(i + 1), name }));
                                    const selected = field(d, "selected");
                                    if (suppliers.length < 2 ||
                                        !suppliers.some((s) => s.id === selected))
                                        throw Error("Укажите минимум два предложения и номер ожидаемого.");
                                    await post("tasks", {
                                        id: crypto.randomUUID(),
                                        block_id: field(d, "block"),
                                        task_type: "case",
                                        question: field(d, "question"),
                                        competency_id: field(d, "skill"),
                                        criteria: field(d, "criteria")
                                            .split("\n")
                                            .filter((s) => s.trim()),
                                        payload: { suppliers },
                                        reference_answer: { selected },
                                    });
                                }, children: [_jsx(Select, { rows: choices, name: "block", label: "\u0411\u043B\u043E\u043A" }), _jsxs("label", { children: ["\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u044F", _jsx("textarea", { required: true, name: "question" })] }), _jsxs("label", { children: ["\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0441 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u043C\u0438 \u043F\u043E \u0441\u0442\u0440\u043E\u043A\u0430\u043C", _jsx("textarea", { required: true, name: "offers" })] }), _jsxs("label", { children: ["\u041D\u043E\u043C\u0435\u0440 \u043E\u0436\u0438\u0434\u0430\u0435\u043C\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F", _jsx("input", { type: "number", min: "1", name: "selected", required: true })] }), _jsxs("label", { children: ["\u041A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u044F", _jsx("input", { name: "skill", required: true })] }), _jsxs("label", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0438 \u043F\u043E \u0441\u0442\u0440\u043E\u043A\u0430\u043C", _jsx("textarea", { name: "criteria", required: true })] })] })] }), _jsxs("label", { children: ["\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", _jsxs("select", { value: position, onChange: (e) => {
                                    choose(e.target.value);
                                    set([]);
                                }, children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C" }), jobs.map((j) => (_jsx("option", { value: j.id, children: j.title }, j.id)))] })] }), _jsx("h3", { children: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0430 \u0434\u043B\u044F \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438" }), _jsxs(Action, { label: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0448\u0430\u0431\u043B\u043E\u043D", save: async (d) => {
                            if (!ids.length)
                                throw Error("Добавьте блок");
                            if (!position)
                                throw Error("Выберите должность.");
                            await template(position, ids);
                            set([]);
                        }, children: [_jsxs("label", { children: ["\u0411\u043B\u043E\u043A", _jsxs("select", { value: "", onChange: (e) => set([...ids, e.target.value]), children: [_jsx("option", { disabled: true, value: "", children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u043A\u043E\u043D\u0435\u0446" }), choices
                                                .filter((b) => !ids.includes(b.id))
                                                .map((b) => (_jsx("option", { value: b.id, children: b.title }, b.id)))] })] }), _jsx("ol", { children: ids.map((id) => (_jsxs("li", { children: [choices.find((b) => b.id === id)?.title, " ", _jsx("button", { type: "button", onClick: () => set(ids.filter((k) => k !== id)), children: "\u0423\u0431\u0440\u0430\u0442\u044C" })] }, id))) }), _jsxs("label", { children: [_jsx("input", { required: true, type: "checkbox" }), " \u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u0448\u0430\u0431\u043B\u043E\u043D \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0439 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438"] })] }, "template" + position), _jsx("h3", { children: "\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0443" }), position && !eligible.length && (_jsxs("p", { children: ["\u041D\u0430 \u044D\u0442\u043E\u0439 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432.", " ", _jsx(Link, { to: "/mentor/employees", children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u2192" })] })), _jsxs(Action, { label: "\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0448\u0430\u0431\u043B\u043E\u043D", save: async (d) => {
                            if (ids.length)
                                throw Error("Сначала сохраните выбранные блоки.");
                            await assign(field(d, "person"), position);
                        }, children: [_jsx(Select, { rows: eligible.map((p) => ({ id: p.id, title: p.full_name })), label: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A", name: "person" }), _jsxs("label", { children: [_jsx("input", { required: true, type: "checkbox" }), " \u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430 \u0438 \u0441\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441\u044B \u044D\u0442\u0430\u043F\u043E\u0432."] })] }, "assign" + position)] }));
        } }));
}
function Inbox() {
    const [filter, set] = useState("");
    return (_jsx(Remote, { load: () => tickets(), children: (rows, refresh) => (_jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u0421\u0442\u0430\u0442\u0443\u0441", _jsxs("select", { value: filter, onChange: (e) => set(e.target.value), children: [_jsx("option", { value: "", children: "\u0412\u0441\u0435" }), _jsx("option", { value: "open", children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435" }), _jsx("option", { value: "closed", children: "\u0417\u0430\u043A\u0440\u044B\u0442\u044B\u0435" })] })] }), rows
                    .filter((t) => !filter || (t.status === "open") === (filter === "open"))
                    .map((t) => (_jsxs("details", { children: [_jsxs("summary", { children: [t.employee_name, " \u00B7 ", t.question] }), _jsxs("p", { children: [t.assignee_name, " \u00B7 ", t.escalation_reason] }), t.answer || (_jsxs(_Fragment, { children: [_jsxs(Action, { label: "\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C", save: async (d) => {
                                        await post("support-requests/" + t.id + "/reply", {
                                            answer: field(d, "answer"),
                                            save_to_kb: d.has("kb"),
                                        });
                                        refresh();
                                    }, children: [_jsxs("label", { children: ["\u041E\u0442\u0432\u0435\u0442", _jsx("textarea", { name: "answer", required: true })] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", name: "kb" }), " \u041E\u0434\u043E\u0431\u0440\u0438\u0442\u044C \u0434\u043B\u044F \u0431\u0430\u0437\u044B \u0437\u043D\u0430\u043D\u0438\u0439"] })] }), _jsx(Action, { label: "\u041F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u0437\u0430\u043C\u0435\u0441\u0442\u0438\u0442\u0435\u043B\u044E", save: async () => {
                                        await post("support-requests/" + t.id + "/escalate", {});
                                        refresh();
                                    } })] }))] }, t.id)))] })) }));
}
function Summary() {
    return (_jsx(Remote, { load: () => Promise.all([reports(), tickets()]), children: ([people, q]) => (_jsxs(_Fragment, { children: [_jsxs(Link, { className: "row", to: "/mentor/support", children: ["\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F \u00B7 ", q.filter((t) => t.status === "open").length] }), _jsxs(Link, { className: "row", to: "/mentor/review", children: ["\u041F\u043E\u043F\u044B\u0442\u043A\u0438 \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435 \u00B7", " ", people
                            .flatMap((p) => p.attempts)
                            .filter((a) => !a.manager_verified).length] }), people.map((p) => (_jsxs("details", { children: [_jsxs("summary", { children: [p.full_name, " \u00B7", " ", p.total_steps
                                    ? p.completed_steps + " из " + p.total_steps
                                    : "Нет назначения"] }), !p.competencies.length && _jsx("p", { children: "\u041D\u0435\u0442 \u043E\u0446\u0435\u043D\u043E\u043A" }), p.competencies.map((c) => (_jsxs("p", { children: [c.competency_id, " \u00B7", " ", c.attempts_count
                                    ? "лучший балл " + c.best_score
                                    : "Нет попыток"] }, c.competency_id))), _jsx(Link, { to: card(p.employee_id), children: "\u041A \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430\u043C \u2192" })] }, p.employee_id)))] })) }));
}
export function ServerPanel({ section }) {
    const views = {
        "": _jsx(Summary, {}),
        analytics: _jsx(Summary, {}),
        support: _jsx(Inbox, {}),
        roadmaps: _jsx(Builder, {}),
        library: (_jsx(Remote, { load: materials, children: (rows) => rows.map((m) => (_jsxs("details", { children: [_jsx("summary", { children: m.title }), _jsx("p", { style: { whiteSpace: "pre-line" }, children: m.raw_text })] }, m.id))) })),
    };
    if (section === "employees")
        return _jsx("div", { className: "stack", children: _jsx(Directory, {}) });
    return views[section] ? (_jsx(_Fragment, { children: _jsxs("section", { className: "box", children: [_jsx("h2", { children: section === "roadmaps"
                        ? "Маршрут по должности"
                        : "Данные сервера" }), views[section]] }) })) : null;
}
