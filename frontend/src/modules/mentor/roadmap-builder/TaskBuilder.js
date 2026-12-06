import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AIGenerator } from "../library/AIGenerator";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Action, Remote } from "../../../shared/Remote";
import { roadmap } from "../../../shared/api/platform";
import { blocks, users } from "../../../shared/api/practice";
import { request } from "../../../shared/api/client";
export function TaskBuilder() {
    const [blockId, setBlockId] = useState("");
    const [recipients, setRecipients] = useState([]);
    const [audienceStatus, setAudienceStatus] = useState("");
    useEffect(() => {
        let active = true;
        setRecipients([]);
        if (!blockId)
            return;
        setAudienceStatus("Загрузка назначений…");
        users().then(async (people) => (await Promise.all(people.map(async (person) => {
            const step = (await roadmap(person.id)).steps.find(s => s.block_id === blockId);
            return step ? [{ id: person.id, name: person.full_name, status: step.status }] : [];
        }))).flat())
            .then(rows => {
            if (!active)
                return;
            setRecipients(rows);
            setAudienceStatus(rows.length ? "" : "Этот блок пока никому не назначен.");
        })
            .catch(error => { if (active)
            setAudienceStatus(error.message); });
        return () => { active = false; };
    }, [blockId]);
    const [kind, setKind] = useState("single_choice");
    const [choices, setChoices] = useState(["", ""]);
    const [correct, setCorrect] = useState(0);
    const [published, setPublished] = useState("");
    const [version, setVersion] = useState(0);
    async function publish(data) {
        const field = (name) => String(data.get(name) || "").trim();
        const question = field("question");
        if (!question)
            throw Error("Введите вопрос.");
        const options = choices.map((text, i) => ({ id: String(i + 1), text: text.trim() }));
        if (kind === "single_choice" && (options.some(o => !o.text) || new Set(options.map(o => o.text)).size !== options.length))
            throw Error("Заполните все варианты и проверьте, что они различаются.");
        if (kind === "text" && (!field("reference") || !field("criteria")))
            throw Error("Укажите эталонный ответ и критерии проверки.");
        await request("/tasks", { method: "POST", json: {
                id: crypto.randomUUID(), block_id: field("block"), question, task_type: kind === "text" ? "oral_exam" : kind,
                competency_id: field("competency"),
                payload: kind === "single_choice" ? { options } : {},
                reference_answer: kind === "single_choice" ? { selected: options[correct].id } : { text: field("reference") },
                criteria: kind === "text" ? field("criteria").split("\n").map(line => line.trim()).filter(Boolean) : [],
                max_attempts: Number(field("attempts")),
            } });
        setPublished(question);
        setChoices(["", ""]);
        setCorrect(0);
        setVersion(v => v + 1);
    }
    return _jsxs(_Fragment, { children: [_jsx(AIGenerator, { onPublished: () => setVersion(v => v + 1) }), _jsxs("section", { className: "box", children: [_jsx("p", { children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0443\u0447\u0435\u0431\u043D\u044B\u0439 \u0431\u043B\u043E\u043A. \u0417\u0430\u0434\u0430\u043D\u0438\u0435 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u0432 \u00AB\u041C\u043E\u0451\u043C \u043F\u0443\u0442\u0438\u00BB \u0443 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432, \u043A\u043E\u0442\u043E\u0440\u044B\u043C \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D \u044D\u0442\u043E\u0442 \u0431\u043B\u043E\u043A." }), _jsx(Remote, { load: blocks, children: list => list.length ? _jsxs(Action, { label: "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C \u0437\u0430\u0434\u0430\u043D\u0438\u0435", save: publish, children: [_jsxs("label", { children: ["\u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0431\u043B\u043E\u043A", _jsxs("select", { className: "input", name: "block", required: true, value: blockId, onChange: e => setBlockId(e.target.value), children: [_jsx("option", { value: "", disabled: true, children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0431\u043B\u043E\u043A" }), list.map(b => _jsxs("option", { value: b.id, children: [b.module_title, " \u00B7 ", b.title] }, b.id))] })] }), blockId && _jsxs("div", { children: [_jsx("strong", { children: "\u041A\u043E\u043C\u0443 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D \u0431\u043B\u043E\u043A" }), _jsx("p", { role: "status", children: audienceStatus }), recipients.map(person => _jsxs("p", { children: [_jsx(Link, { to: "/employee?employee=" + encodeURIComponent(person.id) + "#lesson/" + encodeURIComponent(blockId), children: person.name }), " \u00B7 ", person.status === "locked" ? "откроется после предыдущего шага" : "может открыть блок"] }, person.id)), _jsx(Link, { to: "/mentor/roadmaps", children: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0438 \u043D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043C\u0430\u0440\u0448\u0440\u0443\u0442" })] }), _jsxs("label", { children: ["\u0422\u0438\u043F \u0437\u0430\u0434\u0430\u043D\u0438\u044F", _jsxs("select", { className: "input", value: kind, onChange: e => setKind(e.target.value), children: [_jsx("option", { value: "single_choice", children: "\u0422\u0435\u0441\u0442 \u0441 \u043E\u0434\u043D\u0438\u043C \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u043C \u043E\u0442\u0432\u0435\u0442\u043E\u043C" }), _jsx("option", { value: "text", children: "\u0420\u0430\u0437\u0432\u0451\u0440\u043D\u0443\u0442\u044B\u0439 \u043E\u0442\u0432\u0435\u0442 \u0441 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u043E\u0439 \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435" })] })] }), _jsxs("label", { children: ["\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C\u0430\u044F \u043A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u044F", _jsx("input", { className: "input", name: "competency", required: true, maxLength: 100, pattern: ".*\\S.*" })] }), _jsxs("label", { children: ["\u0412\u043E\u043F\u0440\u043E\u0441", _jsx("textarea", { className: "input", name: "question", required: true })] }), kind === "single_choice" ? _jsxs("fieldset", { children: [_jsx("legend", { children: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0442\u0432\u0435\u0442\u0430" }), _jsx("p", { children: "\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043E\u0434\u0438\u043D \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442." }), choices.map((value, i) => _jsxs("div", { className: "inline", children: [_jsx("input", { type: "radio", name: "correct", checked: correct === i, onChange: () => setCorrect(i), "aria-label": `Правильный вариант ${i + 1}` }), _jsx("input", { className: "input", required: true, "aria-label": `Вариант ${i + 1}`, value: value, onChange: e => setChoices(choices.map((old, j) => i === j ? e.target.value : old)) }), choices.length > 2 && _jsx("button", { type: "button", className: "quiet", "aria-label": `Удалить вариант ${i + 1}`, onClick: () => {
                                                        setChoices(choices.filter((_, j) => i !== j));
                                                        setCorrect(correct === i ? 0 : correct > i ? correct - 1 : correct);
                                                    }, children: "\u00D7" })] }, i)), _jsx("button", { type: "button", className: "secondary", onClick: () => setChoices([...choices, ""]), children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442" })] }) : _jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u042D\u0442\u0430\u043B\u043E\u043D\u043D\u044B\u0439 \u043E\u0442\u0432\u0435\u0442", _jsx("textarea", { className: "input", name: "reference", required: true })] }), _jsxs("label", { children: ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438, \u043A\u0430\u0436\u0434\u044B\u0439 \u0441 \u043D\u043E\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438", _jsx("textarea", { className: "input", name: "criteria", required: true })] })] }), _jsxs("label", { children: ["\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043F\u043E\u043F\u044B\u0442\u043E\u043A", _jsx("input", { className: "input", type: "number", min: "1", max: "20", defaultValue: "3", name: "attempts", required: true })] })] }, version) : _jsx("p", { children: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0443\u0447\u0435\u0431\u043D\u044B\u0439 \u0431\u043B\u043E\u043A \u0432 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0435." }) }, version), published && _jsxs("p", { role: "status", children: ["\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u0435 \u00AB", published, "\u00BB."] }), _jsx(Link, { to: "/mentor/review", children: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043E\u0442\u0432\u0435\u0442\u043E\u0432 \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u043E\u043A \u2192" })] })] });
}
