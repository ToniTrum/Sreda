import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import { getAttempts } from "../../../shared/api/employeeWorkspace";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Practice() {
    const { user, roadmap } = useApp();
    const [attempts, setAttempts] = useState([]);
    useEffect(() => {
        getAttempts(user.id)
            .then(setAttempts)
            .catch(() => setAttempts([]));
    }, [user.id]);
    const practice = roadmap.steps.filter((s) => s.block_type === "practice" ||
        s.block_type === "simulator" ||
        s.block_type === "sandbox");
    return (_jsxs(_Fragment, { children: [_jsx(Heading, { title: "\u041F\u0440\u0430\u043A\u0442\u0438\u043A\u0430", subtitle: "\u0420\u0430\u0431\u043E\u0447\u0438\u0435 \u0437\u0430\u0434\u0430\u0447\u0438 \u0438 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043F\u043E\u043F\u044B\u0442\u043E\u043A." }), _jsxs("div", { className: "frame stack", children: [practice.map((s) => (_jsxs(Card, { title: s.module_title, children: [_jsx("p", { className: "bodytext", children: s.block_title }), _jsx("span", { className: "pill", children: s.status === "completed"
                                    ? "Завершено"
                                    : s.status === "locked"
                                        ? "Откроется позже"
                                        : "Доступно" }), _jsx("div", { className: "actions", children: _jsx("button", { className: "primary", disabled: s.status === "locked", onClick: () => navigate("lesson", s.block_id), children: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0437\u0430\u0434\u0430\u0447\u0443 \u2192" }) })] }, s.step_id))), !practice.length && (_jsx(Empty, { children: "\u041F\u0440\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u044B." })), attempts.length > 0 && (_jsx(Card, { title: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043F\u043E\u043F\u044B\u0442\u043E\u043A", children: attempts.map((a, i) => (_jsxs("div", { className: "row", children: [_jsxs("span", { children: [_jsxs("b", { children: ["\u0417\u0430\u0434\u0430\u043D\u0438\u0435 ", String(a.task_id)] }), _jsxs("small", { children: ["\u041F\u043E\u043F\u044B\u0442\u043A\u0430 ", String(a.attempt_number), " \u00B7 ", String(a.score), " ", "\u0431\u0430\u043B\u043B\u043E\u0432"] })] }), _jsx("span", { className: "end", children: a.passed ? "✓" : "↻" })] }, String(a.id || i)))) }))] })] }));
}
