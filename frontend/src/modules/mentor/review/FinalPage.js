import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loadTeam } from "../../../shared/team";
import { history, evidence, record, marks, outcomes, } from "../../../shared/api/acceptance";
const url = (id) => "/mentor/review/final/" + encodeURIComponent(id);
export function Queue() {
    try {
        const people = loadTeam().employees;
        return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0418\u0442\u043E\u0433\u043E\u0432\u0430\u044F \u043F\u0440\u0438\u0451\u043C\u043A\u0430" }), !people.length && "Добавьте сотрудника в команду.", people.map((p) => (_jsxs(Link, { className: "row", to: url(p.id), children: [p.name, " \u00B7 ", p.position, " \u2192"] }, p.id)))] }));
    }
    catch {
        return _jsx("p", { children: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0447\u0442\u0435\u043D\u0438\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u044B." });
    }
}
function Proof({ proof }) {
    return (_jsxs("details", { children: [_jsx("summary", { children: "\u0414\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u0430 \u043F\u043E \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u044E \u0438 \u0440\u0430\u0431\u043E\u0442\u0430\u043C" }), proof.criteria.map((c) => (_jsxs("article", { children: [_jsx("h3", { children: c.title }), !c.attempts.length && "Нет попыток", c.attempts.map((a) => (_jsxs("div", { children: [_jsxs("small", { children: [new Date(a.date).toLocaleString(), " \u00B7", " ", {
                                        passed: "Зачтено",
                                        retry: "Доработка",
                                        pending: "На проверке",
                                    }[a.status]] }), _jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 \u00B7 ", a.answer] }), a.error && _jsxs("p", { children: ["\u041E\u0448\u0438\u0431\u043A\u0430 \u00B7 ", a.error] }), a.feedback && _jsxs("p", { children: ["\u0420\u0430\u0437\u0431\u043E\u0440 \u00B7 ", a.feedback] })] }, a.id)))] }, c.key))), proof.works.map((w) => (_jsxs("p", { children: [w.text, " \u00B7 ", w.response || "На проверке"] }, w.id)))] }));
}
function Log({ rows }) {
    return (_jsxs(_Fragment, { children: [_jsx("p", { children: rows[0]?.result ?? "Решение пока не принято." }), rows.map((d) => (_jsxs("details", { children: [_jsxs("summary", { children: [new Date(d.date).toLocaleString(), " \u00B7 ", d.author, " \u00B7 ", d.result] }), _jsx("p", { children: d.reason }), d.repeat && (_jsxs("p", { children: ["\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u00B7", " ", d.proof.criteria.find((c) => c.key === d.repeat)?.title] })), [...d.checks, ...d.practice].map((c, i) => (_jsxs("p", { children: [c.title, " \u00B7 ", c.mark, " \u00B7 ", c.note] }, i))), _jsx(Proof, { proof: d.proof })] }, d.id)))] }));
}
export function AcceptanceCard({ id }) {
    try {
        return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0418\u0442\u043E\u0433\u043E\u0432\u0430\u044F \u043F\u0440\u0438\u0451\u043C\u043A\u0430" }), _jsx(Log, { rows: history(id) }), _jsx(Link, { className: "textlink", to: url(id), children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u0438\u0451\u043C\u043A\u0443 \u2192" })] }));
    }
    catch {
        return _jsx("p", { children: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0447\u0442\u0435\u043D\u0438\u044F \u0440\u0435\u0448\u0435\u043D\u0438\u0439." });
    }
}
function Fields({ prefix }) {
    return (_jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u041E\u0442\u043C\u0435\u0442\u043A\u0430", _jsx("select", { name: prefix, children: marks.map((m) => (_jsx("option", { children: m }, m))) })] }), _jsxs("label", { children: ["\u041D\u0430\u0431\u043B\u044E\u0434\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 \u043F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0435", _jsx("textarea", { name: prefix + "note" })] })] }));
}
export function FinalPage() {
    const { id = "" } = useParams();
    try {
        return (_jsx(Editor, { id: id, initial: history(id), proof: evidence(id) }, id));
    }
    catch {
        return _jsx("p", { children: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A \u0438\u043B\u0438 \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u0440\u0438\u0451\u043C\u043A\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B." });
    }
}
function Editor({ id, initial, proof, }) {
    const [rows, set] = useState(initial);
    const [titles, add] = useState(initial[0]?.practice.map((c) => c.title) ?? [""]);
    const [message, notify] = useState("");
    return (_jsxs(_Fragment, { children: [_jsx(Link, { to: "/mentor/employees/" + encodeURIComponent(id), children: "\u2190 \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430" }), _jsxs("h2", { children: ["\u0418\u0442\u043E\u0433\u043E\u0432\u0430\u044F \u043F\u0440\u0438\u0451\u043C\u043A\u0430 \u00B7 ", proof.name] }), _jsx("section", { className: "box", children: _jsx(Log, { rows: rows }) }), _jsxs("form", { onSubmit: (e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    const read = (k) => String(data.get(k) ?? "").trim();
                    const check = (k, title) => ({
                        title,
                        mark: read(k),
                        note: read(k + "note"),
                    });
                    const practice = titles.map((_, i) => check("p" + i, read("title" + i)));
                    try {
                        set(record(id, proof, rows[0]?.id, {
                            practice,
                            checks: proof.criteria.map((c, i) => check("c" + i, c.title)),
                            author: read("author"),
                            reason: read("reason"),
                            repeat: read("repeat"),
                            result: read("result"),
                        }));
                        add(practice.map((c) => c.title));
                        notify("Решение сохранено.");
                    }
                    catch (err) {
                        notify(err instanceof Error ? err.message : "Ошибка сохранения");
                    }
                }, children: [_jsxs("div", { className: "homegrid", children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0423\u0447\u0435\u0431\u043D\u044B\u0435 \u043A\u0440\u0438\u0442\u0435\u0440\u0438\u0438" }), _jsx(Proof, { proof: proof }), !proof.criteria.length && "Нет назначенных блоков.", proof.criteria.map((c, i) => (_jsxs("fieldset", { children: [_jsx("legend", { children: c.title }), _jsx(Fields, { prefix: "c" + i })] }, c.key)))] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0420\u0435\u0430\u043B\u044C\u043D\u0430\u044F \u043F\u0440\u0430\u043A\u0442\u0438\u043A\u0430" }), titles.map((t, i) => (_jsxs("fieldset", { children: [_jsxs("legend", { children: ["\u041D\u0430\u0431\u043B\u044E\u0434\u0435\u043D\u0438\u0435 ", i + 1] }), _jsxs("label", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0439", _jsx("input", { required: true, name: "title" + i, defaultValue: t, readOnly: i < (rows[0]?.practice.length ?? 0) })] }), _jsx(Fields, { prefix: "p" + i })] }, i))), _jsx("button", { type: "button", onClick: () => add([...titles, ""]), children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u0440\u0438\u0442\u0435\u0440\u0438\u0439" }), titles.length > Math.max(1, rows[0]?.practice.length ?? 0) && (_jsx("button", { type: "button", onClick: () => add(titles.slice(0, -1)), children: "\u0423\u0431\u0440\u0430\u0442\u044C \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439" }))] })] }), _jsxs("section", { className: "box", children: [_jsxs("label", { children: ["\u0420\u0435\u0448\u0435\u043D\u0438\u0435", _jsxs("select", { required: true, name: "result", children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0440\u0435\u0448\u0435\u043D\u0438\u0435" }), outcomes.map((o) => (_jsx("option", { children: o }, o)))] })] }), _jsxs("label", { children: ["\u0411\u043B\u043E\u043A \u0434\u043B\u044F \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044F", _jsxs("select", { name: "repeat", children: [_jsx("option", { value: "", children: "\u0411\u0435\u0437 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F" }), proof.criteria.map((c) => (_jsx("option", { value: c.key, children: c.title }, c.key)))] })] }), _jsxs("label", { children: ["\u0410\u0432\u0442\u043E\u0440 \u0440\u0435\u0448\u0435\u043D\u0438\u044F", _jsx("input", { required: true, name: "author" })] }), _jsxs("label", { children: ["\u041E\u0431\u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435", _jsx("textarea", { required: true, name: "reason" })] }), _jsx("button", { className: "primary", children: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0440\u0435\u0448\u0435\u043D\u0438\u0435" })] })] }, rows[0]?.id), _jsx("p", { role: "status", children: message })] }));
}
