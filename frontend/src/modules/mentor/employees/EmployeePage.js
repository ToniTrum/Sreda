import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Attachment } from "../../../shared/Attachment";
import { AcceptanceCard } from "../review/FinalPage";
import { EmployeeHeader } from "./EmployeeHeader";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { profile, importAttempts } from "../../../shared/api/employee";
const statuses = {
    passed: "Зачтено",
    retry: "На доработку",
    pending: "На проверке",
};
export function EmployeePage() {
    const { id = "" } = useParams();
    const [message, set] = useState({ text: "" });
    let data;
    try {
        data = profile(id);
    }
    catch {
        return _jsx("p", { role: "alert", children: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0447\u0442\u0435\u043D\u0438\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438." });
    }
    const { person, routes, attempts, blocks, reviews, all } = data;
    const back = _jsx(Link, { to: "/mentor/employees", children: "\u2190 \u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0438" });
    if (!person)
        return (_jsxs("section", { className: "box", children: [back, _jsx("p", { children: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D." })] }));
    const label = (key) => blocks.find((b) => b.id === key)?.text ?? "Блок недоступен";
    const done = (route, block) => attempts.some((a) => a.roadmapId === route && a.blockId === block && a.status === "passed");
    function download() {
        const rows = routes.flatMap((r) => r.blocks.map((blockId) => ({
            id: crypto.randomUUID(),
            roadmapId: r.id,
            blockId,
            blockTitle: label(blockId),
            routeTitle: r.name,
            date: new Date().toISOString(),
            status: "pending",
            answer: "",
            error: "",
            feedback: "",
        })));
        const url = URL.createObjectURL(new Blob([JSON.stringify({ employeeId: id, attempts: rows }, null, 2)], {
            type: "application/json",
        }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "attempts.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return (_jsxs(_Fragment, { children: [back, _jsx(EmployeeHeader, { person: person }, person.id), _jsx(AcceptanceCard, { id: person.id }), _jsxs("div", { className: "homegrid", children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0438 \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441" }), !routes.length && (_jsxs("p", { children: ["\u041C\u0430\u0440\u0448\u0440\u0443\u0442 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D.", " ", _jsx(Link, { className: "textlink", to: "/mentor/roadmaps", children: "\u041A \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440\u0443 \u2192" })] })), routes.map((r) => {
                                const count = r.blocks.filter((k) => done(r.id, k)).length;
                                return (_jsxs("article", { children: [_jsxs("details", { children: [_jsxs("summary", { children: [r.name, " \u00B7 ", r.position] }), _jsx("ol", { children: r.blocks.map((k) => (_jsxs("li", { children: [blocks.filter(b => b.id === k).map(b => b.file && _jsx(Attachment, { id: b.materialId, file: b.file }, b.id)), label(k), " \u00B7", " ", done(r.id, k)
                                                                ? "Зачтено"
                                                                : (statuses[attempts
                                                                    .filter((a) => a.roadmapId === r.id && a.blockId === k)
                                                                    .at(-1)?.status] ?? "Нет попыток")] }, k))) })] }), _jsxs("p", { children: ["\u0417\u0430\u0447\u0442\u0435\u043D\u043E \u0431\u043B\u043E\u043A\u043E\u0432 \u00B7 ", count, " \u0438\u0437 ", r.blocks.length] }), _jsx("progress", { "aria-label": r.name, value: count, max: r.blocks.length || 1 })] }, r.id));
                            }), routes.length > 0 && (_jsxs("details", { children: [_jsx("summary", { children: "\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u0438\u0437 JSON" }), _jsx("p", { children: "\u041E\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043D\u0443\u0436\u043D\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438, \u0437\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043E\u0442\u0432\u0435\u0442 (answer) \u0438 \u0434\u0430\u0442\u0443 (date). \u0421\u0442\u0430\u0442\u0443\u0441\u044B \u2014 passed (\u0437\u0430\u0447\u0442\u0435\u043D\u043E), retry (\u0434\u043E\u0440\u0430\u0431\u043E\u0442\u043A\u0430), pending (\u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435). \u0414\u043B\u044F \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0439 \u043F\u043E\u043F\u044B\u0442\u043A\u0438 \u0437\u0430\u0434\u0430\u0439\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 id." }), _jsx("button", { className: "secondary", onClick: download, children: "\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0448\u0430\u0431\u043B\u043E\u043D" }), _jsxs("label", { children: ["\u0424\u0430\u0439\u043B \u043F\u043E\u043F\u044B\u0442\u043E\u043A", _jsx("input", { type: "file", accept: ".json", onChange: async (e) => {
                                                    const file = e.target.files?.[0];
                                                    e.target.value = "";
                                                    if (!file)
                                                        return;
                                                    try {
                                                        importAttempts(id, await file.text());
                                                        set({ text: "История сохранена." });
                                                    }
                                                    catch (err) {
                                                        set({
                                                            text: err instanceof Error ? err.message : "Ошибка импорта",
                                                        });
                                                    }
                                                } })] }), _jsx("p", { role: "status", children: message.text })] }))] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043F\u0440\u0430\u043A\u0442\u0438\u043A\u0438" }), !reviews.length && "Работ пока нет.", reviews.map((r) => (_jsxs("article", { children: [_jsxs(Link, { className: "textlink", to: "/mentor/review/" + r.id, children: [r.text, " \u2192"] }), _jsx("p", { children: r.response || "На проверке" })] }, r.id)))] })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043F\u043E\u043F\u044B\u0442\u043E\u043A" }), !attempts.length && "Попыток пока нет.", attempts.map((a, i) => (_jsxs("article", { id: "attempt-" + encodeURIComponent(a.id), ref: (node) => {
                            if (node && location.hash.slice(1) === node.id)
                                node.scrollIntoView();
                        }, children: [_jsxs("h3", { children: ["\u041F\u043E\u043F\u044B\u0442\u043A\u0430 ", i + 1, " \u00B7 ", statuses[a.status]] }), _jsx("time", { dateTime: a.date, children: new Date(a.date).toLocaleString("ru-RU") }), _jsxs("p", { children: [all.find((r) => r.id === a.roadmapId)?.name ?? "Прежний маршрут", " ", "\u00B7 ", label(a.blockId)] }), _jsxs("p", { children: ["\u041E\u0442\u0432\u0435\u0442 \u00B7 ", a.answer] }), a.error && _jsxs("p", { children: ["\u041E\u0448\u0438\u0431\u043A\u0430 \u00B7 ", a.error] }), a.feedback && _jsxs("p", { children: ["\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u00B7 ", a.feedback] })] }, a.id)))] })] }));
}
