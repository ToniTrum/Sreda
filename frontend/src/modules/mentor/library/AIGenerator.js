import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { request } from "../../../shared/api/client";
const labels = { single_choice: "Выбор ответа", sequence: "Порядок действий", case: "Ситуационная задача", oral_exam: "Экзамен: устно или письменно" };
export function AIGenerator({ onPublished }) {
    const [restored] = useState(() => {
        try {
            const value = JSON.parse(sessionStorage.getItem("sreda-ai-draft") || "{}");
            return value && value.source?.id && (!value.draft || Array.isArray(value.draft.blocks)) ? value : {};
        }
        catch {
            return {};
        }
    });
    const lock = useRef(false);
    const [file, setFile] = useState();
    const [source, setSource] = useState(restored.source);
    const [draft, setDraft] = useState(restored.draft);
    const [instructions, setInstructions] = useState("");
    const [count, setCount] = useState(3);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [published, setPublished] = useState(restored.published ?? false);
    useEffect(() => { try {
        sessionStorage.setItem("sreda-ai-draft", JSON.stringify({ source, draft, published }));
    }
    catch { } }, [source, draft, published]);
    function updateBlock(id, patch) { setDraft(old => old ? { ...old, blocks: old.blocks.map(b => b.id === id ? { ...b, ...patch } : b) } : old); }
    function updateTask(blockId, taskId, patch) { setDraft(old => old ? { ...old, blocks: old.blocks.map(b => b.id === blockId ? { ...b, tasks: b.tasks.map(t => t.id === taskId ? { ...t, ...patch } : t) } : b) } : old); }
    async function generate() {
        if (lock.current)
            return;
        lock.current = true;
        setError("");
        setBusy("Загружаем и распознаём документ…");
        try {
            let material = source;
            if (!material) {
                if (!file)
                    return;
                const form = new FormData();
                form.append("file", file);
                material = await request("materials/upload", { method: "POST", form });
                setSource(material);
            }
            setBusy("ИИ анализирует документ и составляет задания…");
            const result = await request("ai/generate-blocks", { method: "POST", timeoutMs: 150000, json: { material_id: material.id, max_blocks: count, save_to_db: false, instructions } });
            setDraft(result);
            setPublished(false);
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy("");
            lock.current = false;
        }
    }
    return _jsxs("section", { className: "box stack", children: [_jsx("h2", { children: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0443\u0447\u0435\u0431\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438 \u0441 \u0418\u0418" }), _jsx("p", { children: "\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 PDF (\u0432\u043A\u043B\u044E\u0447\u0430\u044F \u0441\u043A\u0430\u043D\u044B), TXT \u0438\u043B\u0438 Markdown. \u0418\u0418 \u043F\u043E\u0434\u0431\u0435\u0440\u0451\u0442 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u043F\u043E \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u044E. \u041F\u0435\u0440\u0435\u0434 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0435\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043A\u043E\u043D\u0441\u043F\u0435\u043A\u0442 \u0438 \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u0435 \u043E\u0442\u0432\u0435\u0442\u044B." }), _jsxs("fieldset", { disabled: !!busy, style: { border: 0, padding: 0, minWidth: 0 }, children: [_jsxs("label", { children: ["\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442 (\u0434\u043E 10 \u041C\u0411, 40 \u0441\u0442\u0440\u0430\u043D\u0438\u0446 PDF, \u0434\u043E 60 000 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432 \u0442\u0435\u043A\u0441\u0442\u0430)", _jsx("input", { className: "input", type: "file", accept: ".pdf,.txt,.md", onChange: e => { const f = e.target.files?.[0]; setFile(f); setSource(undefined); setDraft(undefined); setPublished(false); setError(f && f.size > 10 * 1024 * 1024 ? "Файл больше 10 МБ" : ""); } })] }), _jsxs("label", { children: ["\u041C\u0430\u043A\u0441\u0438\u043C\u0443\u043C \u0431\u043B\u043E\u043A\u043E\u0432", _jsx("input", { className: "input", type: "number", min: 1, max: 8, value: count, onChange: e => setCount(Number(e.target.value)) })] }), _jsxs("label", { children: ["\u041F\u043E\u0436\u0435\u043B\u0430\u043D\u0438\u044F \u0418\u0418", _jsx("textarea", { className: "input", rows: 3, maxLength: 2000, value: instructions, onChange: e => setInstructions(e.target.value), placeholder: "\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: \u0441\u0434\u0435\u043B\u0430\u0439 \u0430\u043A\u0446\u0435\u043D\u0442 \u043D\u0430 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F\u0445 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430 \u0438 \u0442\u0438\u043F\u0438\u0447\u043D\u044B\u0445 \u043E\u0448\u0438\u0431\u043A\u0430\u0445" })] }), source && _jsxs("p", { children: ["\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D: ", source.title] }), _jsx("button", { className: "primary", disabled: (!file && !source) || (file && file.size > 10 * 1024 * 1024) || count < 1 || count > 8 || !Number.isInteger(count), onClick: generate, children: draft ? "Сгенерировать заново" : "Создать задания" })] }), busy && _jsxs("p", { role: "status", children: [busy, " \u041D\u0435 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u0439\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443."] }), error && _jsx("p", { role: "alert", children: error }), draft && _jsxs(_Fragment, { children: [_jsx("h3", { children: published ? "Опубликованные блоки" : "Предпросмотр для руководителя" }), draft.blocks.map((block, i) => _jsxs("article", { className: "box", children: [_jsxs("p", { children: ["\u0411\u043B\u043E\u043A ", i + 1, " \u00B7 ", block.module_title] }), _jsx("h3", { children: block.title }), !published && _jsxs("details", { children: [_jsx("summary", { children: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0438 \u043A\u043E\u043D\u0441\u043F\u0435\u043A\u0442" }), _jsxs("fieldset", { disabled: !!busy, children: [_jsxs("label", { children: ["\u041C\u043E\u0434\u0443\u043B\u044C", _jsx("input", { className: "input", maxLength: 200, value: block.module_title, onChange: e => updateBlock(block.id, { module_title: e.target.value }) })] }), _jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0431\u043B\u043E\u043A\u0430", _jsx("input", { className: "input", maxLength: 200, value: block.title, onChange: e => updateBlock(block.id, { title: e.target.value }) })] }), _jsxs("label", { children: ["\u041A\u043E\u043D\u0441\u043F\u0435\u043A\u0442", _jsx("textarea", { className: "input", rows: 8, value: block.theory_markdown, onChange: e => updateBlock(block.id, { theory_markdown: e.target.value }) })] })] })] }), _jsx(Markdown, { children: block.theory_markdown }), _jsxs("p", { className: "small", children: ["\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A: ", block.source_section || source?.title] }), block.tasks.map((task, j) => _jsxs("details", { open: true, children: [_jsxs("summary", { children: [j + 1, ". ", labels[task.task_type], " \u00B7 ", task.question] }), task.payload.hint && _jsx("p", { children: task.payload.hint }), (task.payload.options || task.payload.items)?.map(item => _jsxs("p", { children: [item.text, item.id === task.reference_answer.selected ? " ✓ Правильный ответ" : ""] }, item.id)), task.reference_answer.order && _jsxs("p", { children: ["\u041F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u044F\u0434\u043E\u043A: ", task.reference_answer.order.map(id => task.payload.items?.find(x => x.id === id)?.text || id).join(" → ")] }), task.reference_answer.key_points && _jsxs(_Fragment, { children: [_jsx("b", { children: "\u042D\u0442\u0430\u043B\u043E\u043D \u043E\u0442\u0432\u0435\u0442\u0430" }), _jsx("ul", { children: task.reference_answer.key_points.map((p, k) => _jsx("li", { children: p }, k)) })] }), _jsxs("p", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0438: ", task.criteria.join("; ")] }), !published && _jsxs("details", { children: [_jsx("summary", { children: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0437\u0430\u0434\u0430\u043D\u0438\u0435" }), _jsxs("fieldset", { disabled: !!busy, children: [_jsxs("label", { children: ["\u0412\u043E\u043F\u0440\u043E\u0441", _jsx("textarea", { className: "input", value: task.question, maxLength: 8000, onChange: e => updateTask(block.id, task.id, { question: e.target.value }) })] }), task.payload.options && _jsxs("label", { children: ["\u041F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442", _jsx("select", { className: "input", value: task.reference_answer.selected, onChange: e => updateTask(block.id, task.id, { reference_answer: { selected: e.target.value } }), children: task.payload.options.map(o => _jsx("option", { value: o.id, children: o.text }, o.id)) })] }), task.reference_answer.key_points && _jsxs("label", { children: ["\u042D\u0442\u0430\u043B\u043E\u043D\u043D\u044B\u0435 \u0442\u0435\u0437\u0438\u0441\u044B, \u043A\u0430\u0436\u0434\u044B\u0439 \u0441 \u043D\u043E\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438", _jsx("textarea", { className: "input", rows: 4, value: task.reference_answer.key_points.join("\n"), onChange: e => updateTask(block.id, task.id, { reference_answer: { key_points: e.target.value.split("\n") } }) })] }), _jsxs("label", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0438, \u043A\u0430\u0436\u0434\u044B\u0439 \u0441 \u043D\u043E\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438", _jsx("textarea", { className: "input", value: task.criteria.join("\n"), onChange: e => updateTask(block.id, task.id, { criteria: e.target.value.split("\n") }) })] }), block.tasks.length > 1 && _jsx("button", { className: "quiet", onClick: () => updateBlock(block.id, { tasks: block.tasks.filter(t => t.id !== task.id) }), children: "\u0423\u0431\u0440\u0430\u0442\u044C \u0437\u0430\u0434\u0430\u043D\u0438\u0435 \u0438\u0437 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0430" })] })] })] }, task.id))] }, block.id)), !published && _jsxs("button", { className: "primary", disabled: !!busy, onClick: async () => {
                            if (lock.current)
                                return;
                            lock.current = true;
                            setBusy("Публикуем блоки…");
                            setError("");
                            try {
                                await request("ai/publish-blocks", { method: "POST", json: draft });
                                setPublished(true);
                                onPublished?.();
                            }
                            catch (e) {
                                setError(e.message);
                            }
                            finally {
                                setBusy("");
                                lock.current = false;
                            }
                        }, children: ["\u0423\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0438 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C ", draft.blocks.length, " \u0431\u043B\u043E\u043A(\u0430)"] }), published && _jsxs("p", { role: "status", children: ["\u0411\u043B\u043E\u043A\u0438 \u0438 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B. \u0422\u0435\u043F\u0435\u0440\u044C \u0438\u0445 \u043C\u043E\u0436\u043D\u043E \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438. ", _jsx("a", { href: "/mentor/roadmaps", children: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u2192" })] })] })] });
}
