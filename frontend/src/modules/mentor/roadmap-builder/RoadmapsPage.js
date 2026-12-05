import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { blockTitle } from "../../../shared/library";
import { useState } from "react";
import { Link } from "react-router-dom";
import { catalog, saveRoute } from "../../../shared/api/roadmaps";
const empty = () => ({
    id: crypto.randomUUID(),
    name: "",
    position: "",
    blocks: [],
});
export function RoadmapsPage() {
    const [original, setOriginal] = useState();
    const [draft, set] = useState(empty);
    const [message, notify] = useState("");
    let data;
    try {
        data = catalog();
    }
    catch {
        return _jsx("p", { role: "alert", children: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0443 \u0438\u043B\u0438 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F." });
    }
    const { roadmaps, positions, blocks } = data;
    const dirty = original
        ? JSON.stringify(original) !== JSON.stringify(draft)
        : Boolean(draft.name || draft.position || draft.blocks.length);
    const label = (id) => blockTitle(blocks.find((b) => b.id === id)?.text ?? "Недоступный блок");
    function edit(route) {
        setOriginal(route);
        set(route ?? empty());
        notify("");
    }
    function change(patch) {
        set({ ...draft, ...patch });
        notify("");
    }
    function move(i, j) {
        const order = [...draft.blocks];
        [order[i], order[j]] = [order[j], order[i]];
        change({ blocks: order });
    }
    return (_jsxs("div", { className: "homegrid", children: [_jsxs("form", { className: "box", onSubmit: (e) => {
                    e.preventDefault();
                    try {
                        saveRoute(draft, original);
                        edit();
                        notify("Маршрут сохранён.");
                    }
                    catch (error) {
                        notify(error instanceof Error ? error.message : "Ошибка сохранения");
                    }
                }, children: [_jsx("h2", { children: original ? "Редактирование маршрута" : "Новый маршрут" }), _jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435", _jsx("input", { required: true, value: draft.name, onChange: (e) => change({ name: e.target.value }) })] }), _jsxs("label", { children: ["\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", _jsx("input", { list: "positions", required: true, value: draft.position, onChange: (e) => change({ position: e.target.value }) })] }), _jsx("datalist", { id: "positions", children: positions.map((p) => (_jsx("option", { value: p }, p))) }), _jsx("p", { className: "small", children: "\u041F\u043E\u0441\u043B\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u0443 \u0432\u0441\u0435\u0445 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432 \u0443\u043A\u0430\u0437\u0430\u043D\u043D\u043E\u0439 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438." }), _jsxs("label", { children: ["\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A", _jsxs("select", { value: "", onChange: (e) => change({ blocks: [...draft.blocks, e.target.value] }), children: [_jsx("option", { value: "", disabled: true, children: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0439 \u0431\u043B\u043E\u043A" }), blocks
                                        .filter((b) => !draft.blocks.includes(b.id))
                                        .map((b) => (_jsxs("option", { value: b.id, children: [b.source, " \u00B7 ", blockTitle(b.text)] }, b.id)))] })] }), !blocks.length && (_jsx(Link, { to: "/mentor/library", children: "\u0423\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0431\u043B\u043E\u043A\u0438 \u0432 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0435 \u2192" })), _jsx("ol", { children: draft.blocks.map((id, i) => (_jsxs("li", { children: [label(id), _jsxs("div", { children: [_jsx("button", { type: "button", "aria-label": "Выше, блок " + (i + 1), className: "iconbutton", disabled: !i, onClick: () => move(i, i - 1), children: "\u2191" }), _jsx("button", { type: "button", "aria-label": "Ниже, блок " + (i + 1), className: "iconbutton", disabled: i === draft.blocks.length - 1, onClick: () => move(i, i + 1), children: "\u2193" }), _jsx("button", { type: "button", onClick: () => change({ blocks: draft.blocks.filter((_, k) => i !== k) }), children: "\u0423\u0431\u0440\u0430\u0442\u044C" })] })] }, id))) }), _jsxs("div", { className: "actions", children: [_jsx("button", { className: "primary", disabled: !dirty || !draft.blocks.length, children: original ? "Сохранить изменения" : "Назначить по должности" }), (original || dirty) && (_jsx("button", { type: "button", onClick: () => edit(), children: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C" }))] }), _jsx("p", { role: "status", children: message })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F" }), !roadmaps.length && "Маршрутов пока нет.", roadmaps.map((r) => (_jsxs("article", { children: [_jsxs("details", { children: [_jsxs("summary", { children: [r.name, " \u00B7 ", r.position] }), _jsx("ol", { children: r.blocks.map((id) => (_jsx("li", { children: label(id) }, id))) })] }), _jsx("button", { className: "textlink", disabled: dirty, onClick: () => edit(r), children: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C" })] }, r.id)))] })] }));
}
