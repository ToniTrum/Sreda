import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ExamForm } from "./ExamForm";
import { Icon } from "../../../shared/ui";
import { BlockMedia } from "../../../shared/BlockMedia";
import Markdown from "react-markdown";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import { getBlock, completeBlock, submitTask, track, } from "../../../shared/api/employeeWorkspace";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Learning({ blockId }) {
    const { user, roadmap, refresh } = useApp();
    const [block, setBlock] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        setBlock(null);
        setError("");
        if (!blockId)
            return;
        let active = true;
        function reload() {
            getBlock(blockId)
                .then(data => { if (active) {
                setBlock(data);
                setError("");
            } })
                .catch(error => { if (active)
                setError(error.message); });
        }
        reload();
        window.addEventListener("focus", reload);
        return () => { active = false; window.removeEventListener("focus", reload); };
    }, [blockId]);
    if (!blockId)
        return (_jsxs(_Fragment, { children: [_jsx(Heading, { title: "\u041C\u043E\u0439 \u043F\u0443\u0442\u044C", subtitle: "\u041C\u043E\u0434\u0443\u043B\u0438 \u0432 \u043F\u043E\u0440\u044F\u0434\u043A\u0435, \u0437\u0430\u0434\u0430\u043D\u043D\u043E\u043C \u0442\u0432\u043E\u0438\u043C \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u043E\u043C." }), _jsxs("div", { className: "sec-head", children: [_jsxs("span", { className: "small", children: [roadmap.completed_steps, " \u0438\u0437 ", roadmap.total_steps, " \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E"] }), _jsxs("span", { className: "pill", children: [roadmap.progress_percent, "%"] })] }), roadmap.steps.length ? (_jsx("div", { className: "modulegrid", children: roadmap.steps.map((s, i) => (_jsxs("button", { className: "box module " +
                            (s.status === "available"
                                ? "lav"
                                : s.status === "completed"
                                    ? "mint"
                                    : ""), onClick: () => navigate("lesson", s.block_id), children: [_jsxs("span", { className: "inline between", children: [_jsx("span", { className: "stamp", children: i + 1 }), _jsx("span", { className: "pill", children: s.status === "completed"
                                            ? "Завершено"
                                            : s.status === "locked"
                                                ? "Откроется позже"
                                                : "Доступно" })] }), _jsxs("span", { children: [_jsx("strong", { children: s.module_title }), _jsx("small", { children: s.block_title })] })] }, s.step_id))) })) : (_jsx(Empty, { children: "\u0414\u043B\u044F \u044D\u0442\u043E\u0439 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438 \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D." }))] }));
    const step = roadmap.steps.find((s) => s.block_id === blockId);
    if (!step)
        return _jsx(Empty, { children: "\u042D\u0442\u043E\u0433\u043E \u0431\u043B\u043E\u043A\u0430 \u043D\u0435\u0442 \u0432 \u0442\u0432\u043E\u0451\u043C \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0435." });
    if (step.status === "locked")
        return (_jsxs(_Fragment, { children: [_jsx(Heading, { title: "\u041C\u043E\u0434\u0443\u043B\u044C \u043F\u043E\u043A\u0430 \u0437\u0430\u043A\u0440\u044B\u0442" }), _jsxs(Card, { children: ["\u0417\u0430\u0432\u0435\u0440\u0448\u0438 \u043F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0448\u0430\u0433.", _jsx("div", { className: "actions", children: _jsx("button", { className: "primary", onClick: () => navigate("path"), children: "\u041A \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0443" }) })] })] }));
    if (!block)
        return _jsx("div", { className: "box", children: error || "Загружаем модуль…" });
    return (_jsxs(_Fragment, { children: [_jsx("button", { className: "back", onClick: () => navigate("path"), children: "\u2190 \u041C\u043E\u0439 \u043F\u0443\u0442\u044C" }), _jsx(Heading, { title: block.module_title, subtitle: block.title }), _jsxs("div", { className: "frame stack", children: [_jsxs(Card, { className: "mint", children: [_jsxs("span", { className: "tag", children: [_jsx(Icon, { name: "book" }), " \u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0431\u043B\u043E\u043A"] }), _jsxs("div", { className: "bodytext", children: [_jsx(Markdown, { children: block.theory_markdown }), _jsx(BlockMedia, { items: block.media_items })] }), block.source_section && (_jsxs("p", { className: "small", children: ["\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A: ", block.source_section] }))] }), block.tasks.map(task => task.task_type === "oral_exam" ? _jsx(ExamForm, { task: task }, user.id + "/" + task.id) : _jsx(TaskForm, { task: task }, user.id + "/" + task.id)), !block.tasks.length && (step.status === "completed" ? _jsx("p", { children: "\u0411\u043B\u043E\u043A \u043F\u0440\u043E\u0439\u0434\u0435\u043D." }) :
                        _jsx("button", { className: "primary", onClick: async () => {
                                try {
                                    await completeBlock(block.id, user.id);
                                    await refresh();
                                }
                                catch (e) {
                                    setError(e.message);
                                }
                            }, children: "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0438\u0437\u0443\u0447\u0435\u043D\u0438\u0435" })), error && _jsx(Empty, { children: error })] })] }));
}
function TaskForm({ task }) {
    const { user, refresh } = useApp();
    const [answer, setAnswer] = useState("");
    const [order, setOrder] = useState(() => (task.payload.items || []).map(item => item.id));
    const [text, setText] = useState("");
    const [dragged, setDragged] = useState(null);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const needsText = task.task_type === "text" || task.task_type === "oral_exam";
    const options = (task?.payload.options || []);
    const items = (task?.payload.items || []);
    const suppliers = (task?.payload.suppliers || []);
    async function submit() {
        setBusy(true);
        setError("");
        try {
            const userAnswer = task.task_type === "sequence"
                ? { order }
                : task.task_type === "case"
                    ? { selected: answer, text }
                    : needsText ? { text: text.trim() } : { selected: answer };
            const data = await submitTask(task.id, user.id, userAnswer);
            setResult(data);
            void track(user.id, "task_submitted", { task_id: task.id });
            await refresh();
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    const feedback = result?.ai_feedback;
    return (_jsxs(Card, { title: task.question, children: [(task.task_type === "single_choice" || (task.task_type === "case" && options.length > 0)) && (_jsx("div", { className: "space", children: options.map((o) => (_jsxs("label", { className: "choice", children: [_jsx("input", { type: "radio", name: task.id, checked: answer === o.id, onChange: () => setAnswer(o.id) }), o.text] }, o.id))) })), task.task_type === "sequence" && (_jsxs("div", { className: "space", children: [_jsx("p", { className: "small", children: "\u0420\u0430\u0441\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0448\u0430\u0433\u0438 \u043F\u043E \u043F\u043E\u0440\u044F\u0434\u043A\u0443: \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0438\u0445 \u0438\u043B\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0441\u0442\u0440\u0435\u043B\u043A\u0438." }), order.map((id, i) => (_jsxs("div", { className: "row", draggable: !busy, onDragStart: () => setDragged(id), onDragOver: e => e.preventDefault(), onDragEnd: () => setDragged(null), onDrop: e => { e.preventDefault(); if (busy || !dragged || dragged === id)
                            return; setOrder(old => { const next = old.filter(x => x !== dragged); next.splice(next.indexOf(id), 0, dragged); return next; }); setDragged(null); }, children: [_jsxs("b", { children: [i + 1, ". ", items.find((x) => x.id === id)?.text] }), _jsxs("span", { className: "end", children: [_jsx("button", { className: "quiet", disabled: busy || !i, onClick: () => setOrder((a) => {
                                            const b = [...a];
                                            [b[i - 1], b[i]] = [b[i], b[i - 1]];
                                            return b;
                                        }), children: "\u2191" }), _jsx("button", { className: "quiet", disabled: busy || i === order.length - 1, onClick: () => setOrder((a) => {
                                            const b = [...a];
                                            [b[i + 1], b[i]] = [b[i], b[i + 1]];
                                            return b;
                                        }), children: "\u2193" })] })] }, id)))] })), task.task_type === "case" && (_jsxs(_Fragment, { children: [typeof task.payload.hint === "string" && _jsx("p", { children: task.payload.hint }), _jsx("div", { className: "suppliers space", children: suppliers.map((s) => (_jsxs("label", { className: "choice", children: [_jsx("input", { type: "radio", name: task.id, checked: answer === s.id, onChange: () => setAnswer(s.id) }), _jsx("b", { children: s.name }), _jsx("span", { className: "spec", children: [s.price != null && s.price.toLocaleString("ru-RU") + " ₽", s.days != null && s.days + " дн."].filter(Boolean).join(" · ") }), _jsx("span", { className: "spec", children: [s.cert != null && ("Сертификат: " + (s.cert ? "есть" : "нет")), s.coating].filter(Boolean).join(" · ") })] }, s.id))) }), _jsxs("label", { className: "word", children: ["\u041E\u0431\u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435", _jsx("textarea", { className: "input", rows: 4, maxLength: 8000, value: text, onChange: (e) => setText(e.target.value), placeholder: "\u041E\u0431\u044A\u044F\u0441\u043D\u0438 \u0441\u0432\u043E\u0439 \u0432\u044B\u0431\u043E\u0440" })] })] })), needsText && (_jsxs("label", { className: "word", children: ["\u0422\u0432\u043E\u0439 \u043E\u0442\u0432\u0435\u0442", _jsx("textarea", { className: "input", required: true, maxLength: 8000, rows: 5, value: text, onChange: e => setText(e.target.value) })] })), _jsx("div", { className: "actions", children: _jsx("button", { className: "primary", disabled: busy || (needsText ? !text.trim() : task.task_type === "case" ? !text.trim() || ((suppliers.length > 0 || options.length > 0) && !answer) : task.task_type !== "sequence" && !answer), onClick: submit, children: busy ? "Проверяем…" : "Отправить ответ" }) }), error && _jsx(Empty, { children: error }), result && (_jsxs("div", { className: "hint", role: "status", children: [_jsx("b", { children: result.passed ? "Ответ принят" : "Проверь ответ" }), _jsx("p", { children: String(result.ai_feedback?.summary ||
                            "Результат сохранён.") }), Array.isArray(feedback?.mistakes) && feedback.mistakes.length > 0 && (_jsx("ul", { children: feedback.mistakes.map((reason, i) => _jsx("li", { children: String(reason) }, i)) })), _jsxs("p", { className: "small", children: ["\u0411\u0430\u043B\u043B\u044B: ", String(result.score)] })] }))] }));
}
