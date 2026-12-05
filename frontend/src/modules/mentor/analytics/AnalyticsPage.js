import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { blockTitle } from "../../../shared/library";
import { useState } from "react";
import { Link } from "react-router-dom";
import { report, nameSkill, stats, } from "../../../shared/api/analytics";
const status = {
    passed: "Зачтено",
    retry: "На доработку",
    pending: "На проверке",
};
const pct = (n, d) => Math.round((100 * n) / d) + "%";
function Skill({ tasks }) {
    const b = tasks[0].block;
    const s = stats(tasks);
    const title = b?.skill ?? blockTitle(b?.text ?? "Недоступен");
    return (_jsxs("article", { className: "box", children: [_jsx("h3", { children: title }), s.graded ? (_jsxs(_Fragment, { children: [_jsxs("p", { children: [pct(s.passed, s.graded), " \u00B7 \u0437\u0430\u0447\u0442\u0435\u043D\u043E ", s.passed, " \u0438\u0437 ", s.graded, " ", "\u043E\u0446\u0435\u043D\u0451\u043D\u043D\u044B\u0445"] }), _jsx("meter", { "aria-label": title, value: s.passed, max: s.graded })] })) : (_jsx("p", { children: s.total ? "Ожидает проверки" : "Нет попыток" })), _jsxs("small", { children: ["\u041E\u0446\u0435\u043D\u0435\u043D\u043E \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439 \u00B7 ", s.graded, " \u0438\u0437 ", tasks.length, ". \u041F\u043E\u043F\u044B\u0442\u043E\u043A \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435 \u00B7", " ", s.pending] }), _jsxs("details", { children: [_jsx("summary", { children: "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u044E\u0449\u0438\u0435 \u0437\u0430\u0434\u0430\u043D\u0438\u044F" }), tasks.map((t, i) => (_jsxs("section", { children: [_jsxs("h3", { children: [t.person.name, " \u00B7 ", t.route.name] }), _jsx("p", { style: { whiteSpace: "pre-line" }, children: t.block?.text }), !t.tries.length && "Нет попыток", t.tries.map((a) => (_jsxs("details", { children: [_jsxs("summary", { children: [new Date(a.date).toLocaleString(), " \u00B7 ", status[a.status]] }), _jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 \u00B7 ", a.answer] }), a.error && _jsxs("p", { children: ["\u041E\u0448\u0438\u0431\u043A\u0430 \u00B7 ", a.error] }), a.feedback && _jsxs("p", { children: ["\u0420\u0430\u0437\u0431\u043E\u0440 \u00B7 ", a.feedback] }), _jsx(Link, { className: "textlink", to: "/mentor/employees/" +
                                            t.person.id +
                                            "#attempt-" +
                                            encodeURIComponent(a.id), children: "\u041A \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0443 \u2192" })] }, a.id))), t.check && (_jsxs("p", { children: ["\u041F\u0440\u0438\u0451\u043C\u043A\u0430 \u043E\u0442 ", new Date(t.decision.date).toLocaleString(), " \u00B7", " ", t.decision.author, " \u00B7 ", t.check.mark, " \u00B7 ", t.check.note] }))] }, i)))] })] }));
}
export function AnalyticsPage() {
    const [id, choose] = useState("");
    const [notice, set] = useState({ text: "" });
    let data;
    try {
        data = report(id);
    }
    catch {
        return _jsx("p", { role: "alert", children: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0430\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0438." });
    }
    const { people, team, tasks, groups, blocks } = data;
    const works = team.review.filter((w) => !id || w.employeeId === id);
    return (_jsxs(_Fragment, { children: [_jsxs("section", { className: "box", children: [_jsxs("label", { children: ["\u041E\u0442\u0447\u0451\u0442 \u043F\u043E \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0443", _jsxs("select", { value: id, onChange: (e) => choose(e.target.value), children: [_jsx("option", { value: "", children: "\u0412\u0441\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u0430" }), team.employees.map((e) => (_jsxs("option", { value: e.id, children: [e.name, " \u00B7 ", e.position] }, e.id)))] })] }), _jsxs("p", { children: ["\u0412 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0435 \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E ", blocks.filter((b) => b.approved).length, " \u0438\u0437", " ", blocks.length, " \u0431\u043B\u043E\u043A\u043E\u0432. \u041C\u0430\u0440\u0448\u0440\u0443\u0442\u043E\u0432 \u0432 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0435 \u00B7 ", team.roadmaps.length, "."] }), _jsxs("p", { children: ["\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432 \u0432 \u043E\u0442\u0447\u0451\u0442\u0435 \u00B7 ", people.length, ". \u041F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043E \u0440\u0430\u0431\u043E\u0442 \u00B7", " ", works.filter((w) => w.response).length, " \u0438\u0437 ", works.length, "."] })] }), _jsxs("div", { className: "homegrid", children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041A\u0430\u0440\u0442\u0430 \u043A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u0439" }), _jsx("p", { children: "\u041F\u043E \u0442\u0435\u043A\u0443\u0449\u0438\u043C \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C. \u0415\u0434\u0438\u043D\u0438\u0446\u0430 \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u2014 \u0431\u043B\u043E\u043A \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430 \u0443 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430. \u041B\u044E\u0431\u0430\u044F \u0443\u0441\u043F\u0435\u0448\u043D\u0430\u044F \u043F\u043E\u043F\u044B\u0442\u043A\u0430 \u0434\u0430\u0451\u0442 \u0437\u0430\u0447\u0451\u0442, \u0432 \u0437\u043D\u0430\u043C\u0435\u043D\u0430\u0442\u0435\u043B\u044C \u0432\u0445\u043E\u0434\u044F\u0442 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0445\u043E\u0442\u044F \u0431\u044B \u0441 \u043E\u0434\u043D\u043E\u0439 \u043E\u0446\u0435\u043D\u043A\u043E\u0439. \u041F\u0440\u0438\u0451\u043C\u043A\u0430 \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0430 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E." }), !tasks.length && "Нет назначенных блоков.", [...groups].map(([k, g]) => (_jsx(Skill, { tasks: g }, k)))] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441 \u043A\u043E\u043C\u0430\u043D\u0434\u044B" }), people.map((p) => {
                                const rows = tasks.filter((t) => t.person.id === p.id);
                                return (_jsxs("article", { children: [_jsxs(Link, { className: "textlink", to: "/mentor/employees/" + p.id, children: [p.name, " \u2192"] }), !rows.length && _jsx("p", { children: "\u041D\u0435\u0442 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439" }), [...new Set(rows.map((t) => t.route))].map((r) => {
                                            const items = rows.filter((t) => t.route === r);
                                            const next = items.find((t) => !t.passed);
                                            return (_jsxs("p", { children: [r.name, " \u00B7 \u0437\u0430\u0447\u0442\u0435\u043D\u043E ", stats(items).passed, " \u0438\u0437 ", items.length, ".", " ", next
                                                        ? "Следующий блок · " +
                                                            blockTitle(next.block?.text ?? "недоступен")
                                                        : "Маршрут пройден."] }, r.id));
                                        }), _jsxs("small", { children: ["\u041F\u043E\u043F\u044B\u0442\u043E\u043A \u00B7 ", stats(rows).total, ". \u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0439 \u00B7", " ", team.support.filter((s) => s.employeeId === p.id).length] })] }, p.id));
                            })] })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430 \u0431\u043B\u043E\u043A\u043E\u0432" }), _jsx("p", { children: "\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u043E\u0434\u0438\u043D\u0430\u043A\u043E\u0432\u043E\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u0438 \u0434\u043B\u044F \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u0445 \u0431\u043B\u043E\u043A\u043E\u0432, \u0447\u0442\u043E\u0431\u044B \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0438\u0442\u044C \u0438\u0445 \u043D\u0430 \u043A\u0430\u0440\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u044B." }), blocks
                        .filter((b) => b.approved)
                        .map((b) => {
                        const s = stats(tasks.filter((t) => t.id === b.id));
                        return (_jsxs("details", { children: [_jsxs("summary", { children: [b.source, " \u00B7 ", blockTitle(b.text)] }), _jsxs("p", { children: ["\u0423\u0441\u043F\u0435\u0445 \u043F\u0435\u0440\u0432\u043E\u0439 \u043F\u043E\u043F\u044B\u0442\u043A\u0438 \u00B7", " ", s.first
                                            ? pct(s.success, s.first) +
                                                " (" +
                                                s.success +
                                                " из " +
                                                s.first +
                                                ")"
                                            : "Нет оценённых первых попыток", ". \u041F\u043E\u0432\u0442\u043E\u0440\u043D\u044B\u0445 \u043F\u043E\u043F\u044B\u0442\u043E\u043A \u00B7 ", s.repeats] }), s.errors.map(([error, n]) => (_jsxs("p", { children: [error, " \u00D7 ", n] }, error))), _jsxs("form", { onSubmit: (e) => {
                                        e.preventDefault();
                                        try {
                                            nameSkill(b.id, String(new FormData(e.currentTarget).get("skill")));
                                            set({ text: "Сохранено" });
                                        }
                                        catch {
                                            set({ text: "Ошибка сохранения" });
                                        }
                                    }, children: [_jsxs("label", { children: ["\u041A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u044F", _jsx("input", { name: "skill", defaultValue: b.skill ?? "" })] }), _jsx("button", { className: "secondary", children: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C" })] })] }, b.id));
                    }), _jsx("p", { role: "status", children: notice.text })] })] }));
}
