import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../../app/providers";
import { request } from "../../../shared/api/client";
import { VoiceAnswer } from "../../../shared/VoiceAnswer";
import { Card } from "../../../shared/ui";
export function ExamForm({ task }) {
    const { user, refresh } = useApp();
    const key = "sreda-exam:" + user.id + ":" + task.id;
    const [session, setSession] = useState();
    const [text, setText] = useState("");
    const [mode, setMode] = useState("text");
    const [busy, setBusy] = useState(false);
    const [voiceBusy, setVoiceBusy] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const guard = useRef(false);
    const lastTurn = useRef(undefined);
    const voiceKey = session?.turn_count ?? 0;
    function accept(value) {
        if (value.employee_id !== user.id || value.task_id !== task.id)
            throw new Error("Сессия относится к другому заданию.");
        setSession(value);
        try {
            localStorage.setItem(key, value.session_id);
        }
        catch { /* Server start also resumes active sessions. */ }
        if (lastTurn.current !== undefined && value.turn_count > lastTurn.current)
            setText("");
        lastTurn.current = value.turn_count;
    }
    useEffect(() => {
        let active = true;
        let id = null;
        try {
            id = localStorage.getItem(key);
        }
        catch { }
        if (!id) {
            setLoading(false);
            return;
        }
        request("ai/oral-exam/" + encodeURIComponent(id)).then(value => { if (active)
            accept(value); }).catch(e => { if (active)
            setError(e.message); }).finally(() => { if (active)
            setLoading(false); });
        return () => { active = false; };
    }, [key]);
    async function act(start) {
        if (guard.current)
            return;
        guard.current = true;
        setBusy(true);
        setError("");
        try {
            const value = await request(start ? "ai/oral-exam/start" : "ai/oral-exam/" + session.session_id + "/answer", { method: "POST", timeoutMs: 150000, json: start ? { employee_id: user.id, task_id: task.id, max_turns: 3 } : { answer_text: text.trim(), expected_turn: session.turn_count } });
            accept(value);
            if (value.status === "finished")
                await refresh();
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            guard.current = false;
            setBusy(false);
        }
    }
    return _jsxs(Card, { title: task.question, children: [_jsx("p", { children: "\u042D\u043A\u0437\u0430\u043C\u0435\u043D \u043F\u043E \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0443 \u0431\u043B\u043E\u043A\u0430: \u0434\u043E \u0442\u0440\u0451\u0445 \u043E\u0442\u0432\u0435\u0442\u043E\u0432 \u0441 \u0443\u0442\u043E\u0447\u043D\u044F\u044E\u0449\u0438\u043C\u0438 \u0432\u043E\u043F\u0440\u043E\u0441\u0430\u043C\u0438. \u041C\u043E\u0436\u043D\u043E \u043E\u0442\u0432\u0435\u0447\u0430\u0442\u044C \u043F\u0438\u0441\u044C\u043C\u0435\u043D\u043D\u043E \u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u043C. \u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0438 \u0434\u0438\u0430\u043B\u043E\u0433 \u0443\u0432\u0438\u0434\u0438\u0442 \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C." }), loading ? _jsx("p", { children: "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u043C \u044D\u043A\u0437\u0430\u043C\u0435\u043D\u2026" }) : !session ? _jsx("button", { className: "primary", disabled: busy, onClick: () => act(true), children: busy ? "Готовим вопрос…" : "Начать / продолжить экзамен" }) : _jsxs(_Fragment, { children: [_jsx("div", { className: "space", "aria-live": "polite", children: session.messages.map((m, i) => _jsxs("div", { className: m.role === "assistant" ? "hint" : "box", children: [_jsx("b", { children: m.role === "assistant" ? "Экзаменатор" : "Вы" }), _jsx("p", { style: { whiteSpace: "pre-wrap" }, children: m.text })] }, i)) }), session.status === "in_progress" ? _jsxs(_Fragment, { children: [_jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 ", session.turn_count + 1, " \u0438\u0437 ", session.max_turns] }), _jsxs("label", { children: ["\u0421\u043F\u043E\u0441\u043E\u0431 \u043E\u0442\u0432\u0435\u0442\u0430", _jsxs("select", { value: mode, disabled: busy || voiceBusy, onChange: e => setMode(e.target.value), children: [_jsx("option", { value: "text", children: "\u041F\u0438\u0441\u044C\u043C\u0435\u043D\u043D\u043E" }), _jsx("option", { value: "voice", children: "\u0423\u0441\u0442\u043D\u043E" })] })] }), mode === "voice" && _jsx(VoiceAnswer, { disabled: busy || voiceBusy, onBusy: setVoiceBusy, onText: value => setText(old => old ? old + "\n" + value : value) }, voiceKey), _jsxs("label", { children: [mode === "voice" ? "Проверьте распознанный ответ перед отправкой" : "Ваш ответ", _jsx("textarea", { className: "input", rows: 5, value: text, maxLength: 8000, disabled: busy || voiceBusy, onChange: e => setText(e.target.value) })] }), _jsxs("p", { className: "small", children: [text.length, " / 8000"] }), _jsx("button", { className: "primary", disabled: busy || voiceBusy || !text.trim() || text.length > 8000, onClick: () => act(false), children: busy ? "Экзаменатор проверяет…" : "Отправить ответ" })] }) : _jsxs("div", { className: "hint", role: "status", children: [_jsxs("h3", { children: [session.passed ? "Экзамен зачтён" : "Нужно повторить материал", " \u00B7 ", session.score, "/100"] }), session.mistakes.length > 0 && _jsxs(_Fragment, { children: [_jsx("b", { children: "\u0427\u0442\u043E \u0438\u0441\u043F\u0440\u0430\u0432\u0438\u0442\u044C" }), _jsx("ul", { children: session.mistakes.map((v, i) => _jsx("li", { children: v }, i)) })] }), session.study_recommendations.length > 0 && _jsxs(_Fragment, { children: [_jsx("b", { children: "\u0427\u0442\u043E \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C" }), _jsx("ul", { children: session.study_recommendations.map((v, i) => _jsx("li", { children: v }, i)) })] }), _jsx("p", { children: "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044E." }), !session.passed && _jsx("button", { className: "secondary", disabled: busy, onClick: () => act(true), children: "\u041F\u043E\u043F\u0440\u043E\u0431\u043E\u0432\u0430\u0442\u044C \u0435\u0449\u0451 \u0440\u0430\u0437" })] })] }), error && _jsx("p", { role: "alert", children: error })] });
}
