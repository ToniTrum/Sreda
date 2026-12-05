import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Penguin } from "./Penguin";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { createSupport, getSupport, getMaterials, } from "../../../shared/api/employeeWorkspace";
import { Card } from "../../../shared/ui";
export default function Companion({ close }) {
    const { user } = useApp();
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [busy, setBusy] = useState(false);
    const [tickets, setTickets] = useState([]);
    useEffect(() => {
        getSupport(user.id)
            .then(setTickets)
            .catch(() => { });
    }, [user.id]);
    async function ask() {
        if (!question.trim())
            return;
        setBusy(true);
        try {
            const materials = await getMaterials();
            const q = question.toLowerCase();
            const found = materials
                .flatMap((m) => m.sections.map((s) => ({ ...s, material: m.title })))
                .find((s) => s.title.toLowerCase().includes(q) ||
                s.text
                    .toLowerCase()
                    .split(/[^\p{L}\p{N}]+/u)
                    .some((w) => w.length > 5 && q.includes(w)));
            setAnswer(found
                ? `${found.text}\nИсточник: ${found.material}, ${found.title}`
                : "В базе знаний нет точного ответа. Отправь вопрос куратору.");
        }
        catch (e) {
            setAnswer(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    async function send() {
        if (!question.trim())
            return;
        setBusy(true);
        try {
            await createSupport(user.id, question);
            setAnswer("Вопрос отправлен куратору.");
            setQuestion("");
            setTickets(await getSupport(user.id));
        }
        catch (e) {
            setAnswer(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsx("div", { className: "overlay", onMouseDown: (e) => {
            if (e.target === e.currentTarget)
                close();
        }, children: _jsxs("section", { className: "drawer", role: "dialog", "aria-modal": "true", "aria-label": "\u041F\u043E\u043C\u043E\u0449\u044C \u041F\u0438\u0433\u0430", children: [_jsxs("header", { className: "dhead", children: [_jsx("h2", { children: "\u041F\u043E\u043C\u043E\u0449\u044C \u041F\u0438\u0433\u0430" }), _jsx("button", { className: "iconbutton", onClick: close, "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C", children: "\u00D7" })] }), _jsxs("div", { className: "dbody", children: [_jsxs("div", { className: "inline", children: [_jsx("span", { className: "penguin-portrait", children: _jsx(Penguin, { pose: busy ? "think" : answer ? "happy" : "help" }) }), _jsxs("div", { children: [_jsx("b", { children: "\u041F\u0438\u0433" }), _jsx("p", { className: "small", children: "\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u0431\u0430\u0437\u0435 \u0437\u043D\u0430\u043D\u0438\u0439 \u0438 \u0441\u0432\u044F\u0437\u044C \u0441 \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u043E\u043C" })] })] }), _jsxs("label", { className: "word", children: ["\u0422\u0432\u043E\u0439 \u0432\u043E\u043F\u0440\u043E\u0441", _jsx("textarea", { className: "input", rows: 3, value: question, onChange: (e) => setQuestion(e.target.value), placeholder: "\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: \u043A\u0442\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u0443\u0435\u0442 \u0437\u0430\u043A\u0443\u043F\u043A\u0443?" })] }), _jsxs("div", { className: "actions", children: [_jsx("button", { className: "primary", disabled: busy || !question.trim(), onClick: ask, children: "\u041D\u0430\u0439\u0442\u0438 \u043E\u0442\u0432\u0435\u0442" }), _jsx("button", { className: "secondary", disabled: busy || !question.trim(), onClick: send, children: "\u0421\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u0430" })] }), answer && (_jsx(Card, { title: "\u041E\u0442\u0432\u0435\u0442", children: _jsx("p", { className: "preline", children: answer }) })), tickets.length > 0 && (_jsx(Card, { title: "\u041C\u043E\u0438 \u0432\u043E\u043F\u0440\u043E\u0441\u044B", children: tickets.map((t, i) => (_jsx("div", { className: "row", children: _jsxs("span", { children: [_jsx("b", { children: String(t.question) }), _jsx("small", { children: String(t.status || "Отправлено") }), Boolean(t.answer) && _jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u0430 \u00B7 ", String(t.answer)] })] }) }, String(t.id || i)))) }))] })] }) }));
}
