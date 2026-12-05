import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Icon } from "../../../shared/ui";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { getReport } from "../../../shared/api/employeeWorkspace";
import { Card, Heading } from "../../../shared/ui";
import { navigate } from "../../../app/employeeNavigation";
export default function Progress() {
    const { user, roadmap } = useApp();
    const [report, setReport] = useState(null);
    useEffect(() => {
        getReport(user.id)
            .then(setReport)
            .catch(() => setReport(null));
    }, [user.id, roadmap.completed_steps]);
    return (_jsxs(_Fragment, { children: [_jsx(Heading, { title: "\u041C\u043E\u0439 \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441", subtitle: "\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u044F \u043E\u0446\u0435\u043D\u043A\u0438 \u0438 \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u043A \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E\u0439 \u0440\u0430\u0431\u043E\u0442\u0435." }), _jsxs("div", { className: "pair", children: [_jsxs(Card, { title: "\u041E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043C\u043E\u0434\u0443\u043B\u0438", className: "lav", children: [_jsxs("div", { className: "number space", children: [roadmap.completed_steps, " / ", roadmap.total_steps] }), _jsx("div", { className: "mini-mosaic", children: roadmap.steps.map((s) => (_jsx("i", { className: s.status === "completed" ? "done" : "" }, s.step_id))) }), _jsx("button", { className: "textlink", onClick: () => navigate("path"), children: "\u041F\u043E\u0441\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u2192" })] }), _jsxs(Card, { title: "\u0413\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u043A \u0440\u0430\u0431\u043E\u0442\u0435", children: [_jsx("p", { className: "bodytext", children: user.readiness_verdict === "ready"
                                    ? "Готовность подтверждена руководителем."
                                    : user.readiness_verdict === "extra_practice"
                                        ? "Назначена дополнительная практика."
                                        : "Решение руководителя ожидается после практики." }), report?.readiness_comment != null && (_jsx("p", { children: String(report.readiness_comment) }))] })] }), _jsx("div", { className: "section", children: _jsx(Card, { title: "\u0428\u0430\u0433\u0438 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430", children: roadmap.steps.map((s) => (_jsxs("button", { className: "row", onClick: () => navigate("lesson", s.block_id), children: [_jsx("span", { className: "stamp " + (s.status === "completed" ? "mint" : ""), children: s.status === "completed" ? "✓" : "○" }), _jsxs("span", { children: [_jsx("b", { children: s.module_title }), _jsx("small", { children: s.block_title })] }), _jsx("span", { className: "end", children: _jsx(Icon, { name: "next" }) })] }, s.step_id))) }) })] }));
}
