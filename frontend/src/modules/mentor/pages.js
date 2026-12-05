import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { EmployeeAvatar } from "./employees/EmployeeHeader";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { list } from "../../shared/localLibrary";
import { loadTeam, update } from "../../shared/team";
export function Workspace({ page }) {
    const { id } = useParams();
    const [error, setError] = useState("");
    const [, refresh] = useState(0);
    let team, materials;
    try {
        team = loadTeam();
        materials = list();
    }
    catch {
        return _jsx("p", { role: "alert", children: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430." });
    }
    const blocks = materials.flatMap((m) => m.blocks);
    const approved = blocks.filter((b) => b.approved);
    function submit(event, change) {
        event.preventDefault();
        const form = event.currentTarget, data = new FormData(form);
        try {
            update((t) => change(t, (key) => {
                const value = String(data.get(key) ?? "").trim();
                if (!value)
                    throw Error("Заполните все поля");
                return value;
            }));
            form.reset();
            refresh((n) => n + 1);
            setError("");
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Ошибка сохранения");
        }
    }
    const alert = error && _jsx("p", { role: "alert", children: error });
    if (page === "employees") {
        return (_jsxs("div", { className: "homegrid", children: [_jsxs("form", { className: "box", onSubmit: (e) => submit(e, (t, read) => {
                        const item = {
                            id: crypto.randomUUID(),
                            name: read("name"),
                            position: read("position"),
                        };
                        t.employees.push(item);
                    }), children: [_jsx("h2", { children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435" }), _jsxs("label", { children: ["\u0424\u0438\u043E", _jsx("input", { name: "name", required: true })] }), _jsxs("label", { children: ["\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", _jsx("input", { name: "position", required: true })] }), alert, _jsx("button", { className: "primary", children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C" })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435" }), team.employees.length
                            ? team.employees.map((x) => (_jsxs(Link, { className: "row", to: "/mentor/employees/" + x.id, children: [_jsx(EmployeeAvatar, { person: x }), " ", x.name, " \u00B7 ", x.position, " \u2192"] }, x.id)))
                            : "Сотрудников пока нет."] })] }));
    }
    if (page === "support" || page === "review") {
        const kind = page;
        const review = kind === "review";
        const entries = team[kind].filter((x) => !id || x.id === id);
        return (_jsxs("section", { className: "box", children: [_jsx("h2", { children: review ? "Работы сотрудников" : "Вопросы команды" }), !entries.length &&
                    (id
                        ? review
                            ? "Работа не найдена."
                            : "Обращение не найдено."
                        : review
                            ? "Работ на проверку пока нет."
                            : "Обращений пока нет."), alert, entries.map((x) => (_jsxs("article", { children: [_jsx("h3", { children: team.employees.find((p) => p.id === x.employeeId)?.name }), _jsx("p", { children: x.text }), x.response ? (_jsx("p", { children: x.response })) : review && !id ? (_jsx(Link, { className: "row", to: "/mentor/review/" + x.id, children: "\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u2192" })) : (_jsxs("form", { onSubmit: (e) => submit(e, (t, read) => {
                                const entry = t[kind].find((v) => v.id === x.id);
                                if (!entry || entry.response)
                                    throw Error("Обновите страницу");
                                entry.response =
                                    (review ? read("decision") + " · " : "") +
                                        read("response");
                            }), children: [review && (_jsxs("label", { children: ["\u0420\u0435\u0448\u0435\u043D\u0438\u0435", _jsxs("select", { name: "decision", children: [_jsx("option", { children: "\u041F\u0440\u0438\u043D\u044F\u0442\u043E" }), _jsx("option", { children: "\u041D\u0430 \u0434\u043E\u0440\u0430\u0431\u043E\u0442\u043A\u0443" })] })] })), _jsxs("label", { children: [review ? "Комментарий" : "Ответ", _jsx("textarea", { name: "response", required: true })] }), _jsx("button", { className: "primary", children: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C" })] }))] }, x.id)))] }));
    }
    return (_jsxs("div", { className: "homegrid", children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u044F" }), _jsxs("p", { className: "row", children: ["\u0423\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u0431\u043B\u043E\u043A\u043E\u0432 \u00B7 ", approved.length, " \u0438\u0437 ", blocks.length] }), _jsxs("p", { className: "row", children: ["\u041C\u0430\u0440\u0448\u0440\u0443\u0442\u043E\u0432 \u00B7 ", team.roadmaps.length] }), _jsxs("p", { className: "row", children: ["\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432 \u00B7 ", team.employees.length] })] }), _jsxs("section", { className: "box yellow", children: [_jsx("h2", { children: "\u041F\u0440\u0430\u043A\u0442\u0438\u043A\u0430" }), team.review.length
                        ? "Проверено работ · " +
                            team.review.filter((x) => x.response).length +
                            " из " +
                            team.review.length
                        : "Пока нет результатов сотрудников."] })] }));
}
