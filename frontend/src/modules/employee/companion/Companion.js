import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Penguin } from "./Penguin";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { createSupport, getSupport } from "../../../shared/api/employeeWorkspace";
import { request } from "../../../shared/api/client";
import { Card } from "../../../shared/ui";
export default function Companion({ close, blockId }) {
    const { user } = useApp();
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [quiz, setQuiz] = useState(false);
    const [history, setHistory] = useState([]);
    const [error, setError] = useState("");
    const [source, setSource] = useState("");
    const [busy, setBusy] = useState(false);
    const [tickets, setTickets] = useState([]);
    useEffect(() => {
        getSupport(user.id)
            .then(setTickets)
            .catch(() => { });
    }, [user.id]);
    async function ask(startQuiz = false) {
        const input = question.trim();
        if (busy || (!startQuiz && !input))
            return;
        let message = input;
        if (startQuiz) {
            message = "Задай один проверочный вопрос по теме текущего урока. Не раскрывай ответ.";
        }
        else if (quiz) {
            message = [
                "Прокомментируй последний ответ сотрудника по теме текущего урока. При необходимости задай один следующий вопрос без подсказки.",
                ...history,
                "Сотрудник: " + input,
            ].join("\n");
        }
        setBusy(true);
        setError("");
        try {
            const result = await request("ai/chat", {
                method: "POST",
                json: { employee_id: user.id, block_id: blockId, message },
            });
            setAnswer(result.answer);
            setSource([result.source_material, result.source_section].filter(Boolean).join(" · "));
            if (startQuiz || quiz) {
                const continuing = result.used_llm && result.found_in_kb;
                setQuiz(continuing);
                const previous = startQuiz ? [] : [...history, "Сотрудник: " + input];
                setHistory(continuing ? [...previous, "Пиг: " + result.answer].slice(-8) : []);
                if (continuing)
                    setQuestion("");
                else
                    setError("Пиг не смог продолжить проверку по теме. Можно задать вопрос куратору.");
            }
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    async function send() {
        setError("");
        if (!question.trim())
            return;
        setBusy(true);
        try {
            await createSupport(user.id, question, blockId);
            setQuiz(false);
            setHistory([]);
            setSource("");
            setAnswer("Вопрос отправлен куратору.");
            setQuestion("");
            setTickets(await getSupport(user.id));
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsx("div", { className: "overlay", onMouseDown: (e) => {
            if (e.target === e.currentTarget)
                close();
        }, children: _jsxs("section", { className: "drawer", role: "dialog", "aria-modal": "true", "aria-label": "\u041F\u043E\u043C\u043E\u0449\u044C \u041F\u0438\u0433\u0430", children: [_jsxs("header", { className: "dhead", children: [_jsx("h2", { children: "\u041F\u043E\u043C\u043E\u0449\u044C \u041F\u0438\u0433\u0430" }), _jsx("button", { className: "iconbutton", onClick: close, "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C", children: "\u00D7" })] }), _jsxs("div", { className: "dbody", children: [_jsxs("div", { className: "inline", children: [_jsx("span", { className: "penguin-portrait", children: _jsx(Penguin, { pose: busy ? "think" : answer ? "happy" : "help" }) }), _jsxs("div", { children: [_jsx("b", { children: "\u041F\u0438\u0433" }), _jsx("p", { className: "small", children: "\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u0431\u0430\u0437\u0435 \u0437\u043D\u0430\u043D\u0438\u0439 \u0438 \u0441\u0432\u044F\u0437\u044C \u0441 \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u043E\u043C" })] })] }), _jsxs("label", { className: "word", children: [quiz ? "Твой ответ" : "Твой вопрос", _jsx("textarea", { className: "input", disabled: busy, rows: 3, value: question, onChange: (e) => setQuestion(e.target.value), placeholder: quiz ? "Объясни свой ответ" : "Например: кто согласует закупку?" })] }), _jsxs("div", { className: "actions", children: [_jsx("button", { className: "primary", disabled: busy || !question.trim(), onClick: () => ask(), children: quiz ? "Проверить ответ" : "Спросить Пига" }), _jsx("button", { className: "secondary", disabled: busy || !question.trim(), onClick: send, children: "\u0421\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u0430" })] }), blockId && (_jsx("button", { className: "secondary", disabled: busy, onClick: () => {
                                if (!quiz)
                                    return void ask(true);
                                setQuiz(false);
                                setHistory([]);
                                setAnswer("");
                                setSource("");
                                setError("");
                            }, children: quiz ? "Завершить проверку" : "Проверь меня по теме" })), busy && _jsx("p", { className: "small", role: "status", children: "\u0416\u0434\u0451\u043C \u043E\u0442\u0432\u0435\u0442\u2026" }), error && _jsx("p", { className: "hint", role: "alert", children: error }), answer && (_jsxs(Card, { title: "\u041E\u0442\u0432\u0435\u0442", children: [_jsx("p", { className: "preline", "aria-live": "polite", children: answer }), source && _jsxs("p", { className: "small", children: ["\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A: ", source] })] })), tickets.length > 0 && (_jsx(Card, { title: "\u041C\u043E\u0438 \u0432\u043E\u043F\u0440\u043E\u0441\u044B", children: tickets.map((t, i) => (_jsx("div", { className: "row", children: _jsxs("span", { children: [_jsx("b", { children: String(t.question) }), _jsx("small", { children: String(t.status || "Отправлено") }), Boolean(t.answer) && _jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u0430 \u00B7 ", String(t.answer)] })] }) }, String(t.id || i)))) }))] })] }) }));
}
