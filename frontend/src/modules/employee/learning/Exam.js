import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { ApiError, request } from "../../../shared/api/client";
import { track } from "../../../shared/api/employeeWorkspace";
import { Card } from "../../../shared/ui";
import { VoiceAnswer } from "./VoiceAnswer";
import { ExamResult } from "./ExamResult";
export function Exam({ employee, task, question, maxAttempts, refresh }) {
    const key = "sreda.exam." + JSON.stringify([employee, task]);
    const [saved, remember] = useState(() => sessionStorage.getItem(key));
    const [oral, mode] = useState(Boolean(saved));
    const [session, setSession] = useState();
    const [written, write] = useState("");
    const [reply, answer] = useState("");
    const [result, setResult] = useState();
    const [busy, wait] = useState("");
    const [error, fail] = useState("");
    const [retry, reload] = useState(0);
    const path = "ai/oral-exam/";
    useEffect(() => {
        if (!saved)
            return;
        const controller = new AbortController();
        wait("Восстанавливаем экзамен…");
        fail("");
        request(path + encodeURIComponent(saved), { signal: controller.signal }).then(s => {
            if (controller.signal.aborted)
                return;
            if (s.employee_id !== employee || s.task_id !== task)
                throw new ApiError("Сессия не относится к этому заданию.", 404);
            setSession(s);
        }).catch(e => {
            if (controller.signal.aborted)
                return;
            fail(e.message);
            if (e instanceof ApiError && e.status === 404) {
                sessionStorage.removeItem(key);
                remember(null);
            }
        }).finally(() => { if (!controller.signal.aborted)
            wait(""); });
        return () => controller.abort();
    }, [saved, retry, employee, task, key]);
    const attemptId = session?.attempt_id;
    const [detail, setDetail] = useState();
    useEffect(() => {
        if (!attemptId)
            return;
        const controller = new AbortController();
        request("employees/" + encodeURIComponent(employee) + "/attempts", { signal: controller.signal }).then(rows => {
            const completed = rows.find(row => row.id === attemptId);
            if (!controller.signal.aborted && completed) {
                setDetail({ ...completed, attempts_left: maxAttempts == null ? undefined :
                        Math.max(0, maxAttempts - rows.filter(row => row.task_id === task).length) });
            }
        }).catch(() => { });
        return () => controller.abort();
    }, [attemptId, employee, task, maxAttempts]);
    async function send() {
        fail("");
        wait("ИИ-экзаменатор анализирует ответ…");
        try {
            if (!oral) {
                setResult(await request("tasks/" + encodeURIComponent(task) + "/submit", {
                    method: "POST", json: { employee_id: employee, user_answer: { text: written.trim() } },
                }));
            }
            else {
                const next = await request(session ? path + encodeURIComponent(session.session_id) + "/answer" : path + "start", {
                    method: "POST", json: session ? { answer_text: reply.trim() } : { employee_id: employee, task_id: task },
                });
                setSession(next);
                sessionStorage.setItem(key, next.session_id);
                answer("");
                if (next.status !== "finished")
                    return;
            }
            void track(employee, "task_submitted", { task_id: task });
            await refresh?.();
        }
        catch (e) {
            fail(e.message);
            if (oral && session?.status === "in_progress") {
                remember(session.session_id);
                setSession(undefined);
            }
        }
        finally {
            wait("");
        }
    }
    return _jsxs(Card, { title: question, children: [_jsx("div", { className: "actions", children: [false, true].map(dialog => _jsx("button", { className: oral === dialog ? "primary" : "secondary", "aria-pressed": oral === dialog, disabled: !!busy, onClick: () => { mode(dialog); fail(""); }, children: dialog ? "Устно с ИИ-экзаменатором" : "Письменный ответ" }, String(dialog))) }), oral ? _jsxs(_Fragment, { children: [session?.messages.map((m, i) => _jsx("div", { className: "row", children: _jsxs("div", { children: [_jsx("b", { children: m.role === "assistant" ? "Экзаменатор" : "Твой ответ" }), _jsx("p", { className: "preline", children: m.text })] }) }, i)), !session && _jsx("button", { className: "primary", disabled: !!busy, onClick: () => saved ? reload(v => v + 1) : send(), children: saved ? "Восстановить сессию" : "Начать экзамен" }), session?.status === "in_progress" && _jsx(VoiceAnswer, { value: reply, change: answer, disabled: !!busy, submit: send }, "oral"), session?.status === "finished" && _jsxs(_Fragment, { children: [_jsx(ExamResult, { result: detail && detail.id === attemptId ? { ...session, ...detail } : session, employee: employee }), _jsx("button", { className: "secondary", disabled: !!busy, onClick: () => {
                                    sessionStorage.removeItem(key);
                                    remember(null);
                                    setSession(undefined);
                                    answer("");
                                    fail("");
                                }, children: "\u041D\u043E\u0432\u0430\u044F \u043F\u043E\u043F\u044B\u0442\u043A\u0430" })] })] }) : _jsxs(_Fragment, { children: [_jsx(VoiceAnswer, { value: written, change: write, disabled: !!busy, submit: send }, "written"), result && _jsx(ExamResult, { result: result, employee: employee })] }), busy && _jsx("p", { role: "status", className: "hint", children: busy }), error && _jsx("p", { role: "alert", children: error })] });
}
