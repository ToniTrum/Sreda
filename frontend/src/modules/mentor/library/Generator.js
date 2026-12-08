import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import Markdown from "react-markdown";
import { Remote } from "../../../shared/Remote";
import { request } from "../../../shared/api/client";
import { materials } from "../../../shared/api/platform";
import { Feedback } from "../../../shared/ui";
function prepareTask(task) {
    const { payload } = task;
    if (task.task_type === "case" && !payload.suppliers?.length && payload.options?.length) {
        return { ...task, payload: { ...payload, suppliers: payload.options.map(o => ({ id: o.id, name: o.text })) } };
    }
    if (task.task_type === "sequence" && !payload.items?.length && payload.options?.length) {
        return { ...task, payload: { ...payload, items: payload.options } };
    }
    return task;
}
function canSubmit(task) {
    if (task.task_type === "case")
        return true;
    const sequence = task.task_type === "sequence";
    const choices = sequence ? task.payload.items : task.payload.options;
    if (!choices?.length || choices.some(option => !option.id || !option.text))
        return false;
    const ids = new Set(choices.map(option => option.id));
    if (ids.size !== choices.length)
        return false;
    // Closed answers are compared to the full reference object on the server.
    if (Object.keys(task.reference_answer).length !== 1)
        return false;
    if (!sequence)
        return ids.has(String(task.reference_answer.selected)) && typeof task.reference_answer.selected === "string";
    const order = task.reference_answer.order;
    return Array.isArray(order) && order.length === ids.size &&
        new Set(order).size === ids.size && order.every(id => ids.has(id));
}
function GeneratorForm({ initial, changed }) {
    const [sources, setSources] = useState(initial);
    const [source, select] = useState(initial[0]);
    const [count, setCount] = useState(3);
    const [preview, setPreview] = useState();
    const [busy, wait] = useState("");
    const [error, fail] = useState("");
    const [notice, notify] = useState("");
    const [publishing, lockDraft] = useState(false);
    async function run(label, operation) {
        wait(label);
        fail("");
        notify("");
        try {
            await operation();
        }
        catch (e) {
            fail(e instanceof Error ? e.message : "Ошибка запроса.");
        }
        finally {
            wait("");
        }
    }
    async function generate() {
        if (!source)
            return;
        const result = await request("ai/generate-blocks", {
            method: "POST", json: { material_id: source.id, max_blocks: count, save_to_db: false },
        });
        setPreview({ ...result, blocks: result.blocks.map(b => ({
                ...b, id: crypto.randomUUID(), tasks: b.tasks.map(t => ({ ...prepareTask(t), id: crypto.randomUUID() })),
            })) });
    }
    async function publish() {
        if (!preview)
            return;
        // Keep the reviewed IDs stable across retries, including a lost POST response.
        lockDraft(true);
        const existing = await request("blocks");
        for (const { tasks, ...block } of preview.blocks) {
            let savedTasks = [];
            if (existing.some(b => b.id === block.id)) {
                const saved = await request("blocks/" + block.id);
                savedTasks = saved.tasks;
            }
            else {
                await request("blocks", { method: "POST", json: { ...block, source_material_id: preview.material_id } });
            }
            for (const task of tasks) {
                if (!savedTasks.some(t => t.id === task.id)) {
                    await request("tasks", { method: "POST", json: { ...task, block_id: block.id } });
                }
            }
        }
        changed();
        setPreview(undefined);
        lockDraft(false);
        notify("Блоки и задания опубликованы.");
    }
    function edit(id, patch) {
        if (preview)
            setPreview({ ...preview, blocks: preview.blocks.map(b => b.id === id ? { ...b, ...patch } : b) });
    }
    return _jsxs(_Fragment, { children: [!preview && _jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u0418\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B", _jsxs("select", { className: "input", disabled: !!busy, value: source?.id ?? "", onChange: e => select(sources.find(m => String(m.id) === e.target.value)), children: [!sources.length && _jsx("option", { value: "", children: "\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442" }), sources.map(m => _jsx("option", { value: m.id, children: m.title }, m.id))] })] }), _jsxs("label", { children: ["\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 (.pdf, .txt, .md)", _jsx("input", { type: "file", className: "input", disabled: !!busy, accept: ".pdf,.txt,.md", onChange: e => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (file)
                                        void run("Загружаем документ…", async () => {
                                            const form = new FormData();
                                            form.append("file", file);
                                            const material = await request("materials/upload", { method: "POST", form });
                                            setSources(rows => [...rows, material]);
                                            select(material);
                                            changed();
                                        });
                                } })] }), _jsxs("label", { children: ["\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0431\u043B\u043E\u043A\u043E\u0432", _jsx("select", { className: "input", disabled: !!busy, value: count, onChange: e => setCount(Number(e.target.value)), children: [1, 2, 3, 4, 5].map(n => _jsx("option", { children: n }, n)) })] }), _jsx("button", { className: "primary", disabled: !!busy || !source, onClick: () => run("ИИ анализирует материал и формирует уроки…", generate), children: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A" })] }), preview && _jsxs(_Fragment, { children: [_jsx("h3", { children: "\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440" }), _jsx("span", { className: "pill", children: preview.used_llm ? "Сгенерировано ИИ" : "Резервная генерация" }), !preview.blocks.length && _jsx("p", { children: "\u0412 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0435 \u043D\u0435\u0442 \u0431\u043B\u043E\u043A\u043E\u0432." }), preview.blocks.map(b => _jsxs("article", { className: "box", children: [_jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0431\u043B\u043E\u043A\u0430", _jsx("input", { className: "input", value: b.title, disabled: publishing, onChange: e => edit(b.id, { title: e.target.value }) })] }), _jsxs("label", { children: ["\u0422\u0435\u043E\u0440\u0438\u044F (Markdown)", _jsx("textarea", { className: "input", rows: 6, disabled: publishing, value: b.theory_markdown, onChange: e => edit(b.id, { theory_markdown: e.target.value }) })] }), _jsx("div", { className: "bodytext", children: _jsx(Markdown, { children: b.theory_markdown }) }), b.tasks.map(t => _jsxs("div", { children: [_jsx("h3", { children: t.question }), !canSubmit(t) && _jsx(Feedback, { tone: "error", children: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0438 \u044D\u0442\u0430\u043B\u043E\u043D \u043D\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u044B. \u0423\u0434\u0430\u043B\u0438\u0442\u0435 \u0431\u043B\u043E\u043A \u0438\u043B\u0438 \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A." }), t.payload.hint && _jsx("p", { children: t.payload.hint }), _jsx("ul", { children: (t.payload.suppliers?.map(o => o.name) ?? (t.payload.items ?? t.payload.options ?? []).map(o => o.text))
                                            .map((label, i) => _jsx("li", { children: label }, i)) }), _jsxs("p", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0438 \u00B7 ", t.criteria.join(" · ") || "Не указаны"] }), _jsxs("details", { children: [_jsx("summary", { children: "\u042D\u0442\u0430\u043B\u043E\u043D \u043E\u0442\u0432\u0435\u0442\u0430" }), _jsx("pre", { children: JSON.stringify(t.reference_answer, null, 2) })] })] }, t.id)), _jsx("button", { className: "secondary", disabled: publishing, onClick: () => setPreview({ ...preview, blocks: preview.blocks.filter(item => item.id !== b.id) }), children: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0438\u0437 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0430" })] }, b.id)), _jsxs("div", { className: "actions", children: [_jsx("button", { className: "primary", disabled: !!busy || !preview.blocks.length || preview.blocks.some(b => !b.title.trim() || b.tasks.some(t => !canSubmit(t))), onClick: () => run("Публикуем блоки и задания…", publish), children: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C" }), !publishing && _jsx("button", { className: "secondary", onClick: () => { setPreview(undefined); fail(""); }, children: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043A \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430\u043C" })] })] }), busy && _jsx(Feedback, { tone: "loading", children: busy }), error && _jsx(Feedback, { tone: "error", children: error }), notice && _jsx(Feedback, { tone: "success", children: notice })] });
}
export function Generator({ changed }) {
    const [open, show] = useState(false);
    const [opened, markOpened] = useState(false);
    return _jsxs("section", { className: "box", children: [_jsx("button", { className: "secondary", "aria-expanded": open, onClick: () => { markOpened(true); show(!open); }, children: "\u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0443\u0447\u0435\u0431\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438 \u0441 \u0418\u0418" }), _jsx("div", { hidden: !open, children: opened && _jsx(Remote, { load: materials, children: rows => _jsx(GeneratorForm, { initial: rows, changed: changed }) }) })] });
}
