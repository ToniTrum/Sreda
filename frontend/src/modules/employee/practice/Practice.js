import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Exam } from "../learning/Exam";
import { BlockMedia } from "../../../shared/BlockMedia";
import Markdown from "react-markdown";
import { portal, post } from "../../../shared/api/platform";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Remote, Action } from "../../../shared/Remote";
import { users, answer, detail, } from "../../../shared/api/practice";
function Case({ t, id }) {
    const [result, set] = useState();
    return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: t.question }), _jsx("p", { children: t.criteria.join(" · ") }), result ? (_jsxs(_Fragment, { children: [_jsxs("p", { children: ["\u041F\u043E\u043F\u044B\u0442\u043A\u0430 ", result.attempt_number, " \u00B7 ", result.ai_feedback.summary] }), _jsx("button", { onClick: () => set(undefined), children: "\u041D\u043E\u0432\u0430\u044F \u043F\u043E\u043F\u044B\u0442\u043A\u0430" })] })) : (_jsxs(Action, { label: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0440\u0435\u0448\u0435\u043D\u0438\u0435", save: async (d) => set(await answer(t.id, id, String(d.get("selected")), String(d.get("text")))), children: [_jsxs("label", { children: ["\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435", _jsxs("select", { required: true, name: "selected", children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435" }), t.payload.suppliers?.map((o) => (_jsx("option", { value: o.id, children: [
                                            o.name,
                                            o.price && o.price + " ₽",
                                            o.days && o.days + " дн.",
                                        ]
                                            .filter(Boolean)
                                            .join(" · ") }, o.id)))] })] }), _jsxs("label", { children: ["\u041E\u0431\u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435", _jsx("textarea", { required: true, name: "text" })] })] }))] }));
}
export function Practice() {
    const { id = "" } = useParams(), [person, set] = useState(new URLSearchParams(location.search).get("employee") || "");
    return (_jsx("main", { className: "main", children: _jsx(Remote, { load: () => Promise.all([detail(id), users()]), children: ([b, people]) => (_jsxs(_Fragment, { children: [person && _jsx(Link, { to: portal(person), children: "\u2190 \u041C\u043E\u0439 \u043C\u0430\u0440\u0448\u0440\u0443\u0442" }), person && !b.tasks.length && (_jsx(Action, { label: "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0438\u0437\u0443\u0447\u0435\u043D\u0438\u0435", save: async () => {
                            await post("blocks/" + encodeURIComponent(id) + "/complete", {
                                employee_id: person,
                            });
                        } })), _jsx("h1", { children: b.title }), _jsx(Markdown, { children: b.theory_markdown }), _jsx(BlockMedia, { items: b.media_items }), _jsxs("label", { children: ["\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438", _jsxs("select", { value: person, onChange: (e) => set(e.target.value), children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430" }), people.map((p) => (_jsx("option", { value: p.id, children: p.full_name }, p.id)))] })] }), person &&
                        b.tasks
                            .filter((t) => t.task_type !== "case" || !t.payload.suppliers?.length)
                            .map((t) => t.task_type === "oral_exam"
                            ? _jsx(Exam, { task: t.id, employee: person, question: t.question, maxAttempts: t.max_attempts }, person + t.id)
                            : _jsx(Other, { t: t, id: person }, person + t.id)), person &&
                        b.tasks
                            .filter((t) => t.task_type === "case" && t.payload.suppliers?.length)
                            .map((t) => _jsx(Case, { id: person, t: t }, person + t.id))] })) }, id) }));
}
function Other({ t, id }) {
    const [result, set] = useState();
    const items = t.payload.items ?? [];
    const options = (rows) => (_jsxs("select", { name: "option", required: true, children: [_jsx("option", { value: "", children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435" }), rows.map((x) => (_jsx("option", { value: x.id, children: x.text }, x.id)))] }));
    return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: t.question }), _jsx(Action, { label: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442", save: async (d) => {
                    const order = d.getAll("option");
                    if (new Set(order).size !== order.length)
                        throw Error("Каждый этап выбирается один раз.");
                    const user_answer = t.task_type === "sequence"
                        ? { order }
                        : t.task_type === "single_choice"
                            ? { selected: order[0] }
                            : { text: d.get("text") };
                    set((await post("tasks/" + encodeURIComponent(t.id) + "/submit", {
                        employee_id: id,
                        user_answer,
                    })));
                }, children: t.task_type === "sequence" ? (items.map((x, i) => (_jsxs("label", { children: ["\u042D\u0442\u0430\u043F ", i + 1, options(items)] }, x.id)))) : t.task_type === "single_choice" ? (_jsxs("label", { children: ["\u041E\u0442\u0432\u0435\u0442", options(t.payload.options ?? [])] })) : (_jsxs("label", { children: ["\u0422\u0435\u043A\u0441\u0442 \u043E\u0442\u0432\u0435\u0442\u0430", _jsx("textarea", { required: true, name: "text" })] })) }), result && _jsx("p", { children: result.ai_feedback.summary })] }));
}
