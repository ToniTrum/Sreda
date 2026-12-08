import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { loadCompanyStructure } from "../../../shared/api/companyStructure";
import { Icon } from "../../../shared/ui";
import { TeamDirectory } from "../../../shared/ui/TeamDirectory";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import { getColleagues, getMaterials, track, } from "../../../shared/api/employeeWorkspace";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Company({ tab: requestedTab }) {
    const tab = requestedTab === "team" || requestedTab === "docs" ? requestedTab : "";
    const { user } = useApp();
    const [departments, setDepartments] = useState([]);
    const [diagram, setDiagram] = useState(null);
    const [colleagues, setColleagues] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [selected, setSelected] = useState(null);
    const [zoom, setZoom] = useState(0.75);
    const [pan, setPan] = useState({ x: 20, y: 25 });
    const [error, setError] = useState("");
    const [teamError, setTeamError] = useState("");
    const [docsError, setDocsError] = useState("");
    const drag = useRef(null);
    useEffect(() => {
        loadCompanyStructure().then(({ departments, diagram }) => {
            setDepartments(departments);
            setDiagram(diagram);
        }).catch(e => setError(e.message));
        getColleagues().then(setColleagues).catch(e => setTeamError(e.message));
        getMaterials().then(setMaterials).catch(e => setDocsError(e.message));
    }, []);
    const my = colleagues.find((c) => c.id === user.id);
    const myDept = departments.find((d) => d.title === my?.department);
    const selectedDept = departments.find((d) => d.id === selected);
    const members = colleagues.filter((c) => c.department === selectedDept?.title);
    const tabs = [
        ["", "Работа компании"],
        ["team", "Коллектив"],
        ["docs", "Документы и термины"],
    ];
    function focusMy() {
        if (!myDept || !diagram)
            return;
        const node = diagram.nodes.find((n) => n.id === myDept.id);
        if (!node)
            return;
        setSelected(node.id);
        setZoom(0.9);
        setPan({ x: 200 - node.x * 0.9, y: 180 - node.y * 0.9 });
        void track(user.id, "own_department_opened", { department_id: node.id });
    }
    function onWheel(e) {
        e.preventDefault();
        setZoom((z) => Math.max(0.4, Math.min(1.7, z * (e.deltaY < 0 ? 1.1 : 0.9))));
    }
    return (_jsxs(_Fragment, { children: [_jsx(Heading, { title: "\u041A\u043E\u043C\u043F\u0430\u043D\u0438\u044F", subtitle: "\u041A\u0430\u043A \u0443\u0441\u0442\u0440\u043E\u0435\u043D\u0430 \u0440\u0430\u0431\u043E\u0442\u0430, \u043A\u0442\u043E \u043F\u043E\u043C\u043E\u0433\u0430\u0435\u0442 \u0438 \u0433\u0434\u0435 \u043D\u0430\u0439\u0442\u0438 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B." }), _jsx("div", { className: "tabs", children: tabs.map(([id, label]) => (_jsx("button", { className: "tab " + ((tab || "") === id ? "on" : ""), onClick: () => navigate("company", id || undefined), children: label }, id))) }), !tab ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "canvas-toolbar", children: [_jsxs("div", { children: [_jsx("b", { children: diagram?.title || "Карта компании" }), _jsx("p", { className: "small", children: "\u041F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u0439 \u043F\u043E\u043B\u0435, \u043C\u0430\u0441\u0448\u0442\u0430\u0431\u0438\u0440\u0443\u0439 \u043A\u043E\u043B\u0435\u0441\u043E\u043C \u0438 \u0432\u044B\u0431\u0438\u0440\u0430\u0439 \u043E\u0442\u0434\u0435\u043B." })] }), _jsxs("div", { className: "inline", children: [_jsx("button", { className: "secondary", onClick: focusMy, children: "\u041C\u043E\u0439 \u043E\u0442\u0434\u0435\u043B" }), _jsx("button", { className: "iconbutton", onClick: () => setZoom((z) => Math.min(1.7, z + 0.15)), "aria-label": "\u0423\u0432\u0435\u043B\u0438\u0447\u0438\u0442\u044C", children: "+" }), _jsx("button", { className: "iconbutton", onClick: () => setZoom((z) => Math.max(0.4, z - 0.15)), "aria-label": "\u0423\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u044C", children: "\u2212" })] })] }), diagram && !diagram.nodes.length && _jsx(Empty, { children: "\u0421\u0445\u0435\u043C\u0430 \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438 \u043F\u043E\u043A\u0430 \u043F\u0443\u0441\u0442\u0430." }), _jsxs("div", { className: "company-layout", children: [_jsx("div", { className: "canvas-frame", onWheel: onWheel, onPointerDown: (e) => {
                                    if (e.target.closest(".canvas-node"))
                                        return;
                                    drag.current = {
                                        x: e.clientX,
                                        y: e.clientY,
                                        px: pan.x,
                                        py: pan.y,
                                    };
                                    e.currentTarget.setPointerCapture(e.pointerId);
                                }, onPointerMove: (e) => {
                                    if (drag.current)
                                        setPan({
                                            x: drag.current.px + e.clientX - drag.current.x,
                                            y: drag.current.py + e.clientY - drag.current.y,
                                        });
                                }, onPointerUp: () => (drag.current = null), onPointerCancel: () => (drag.current = null), children: _jsx("div", { className: "canvas-world", style: {
                                        transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
                                    }, children: diagram && (_jsxs(_Fragment, { children: [_jsxs("svg", { className: "canvas-edges", width: "1200", height: "650", "aria-hidden": "true", children: [_jsx("defs", { children: _jsx("marker", { id: "arrow", viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse", children: _jsx("path", { d: "M0 0 L10 5 L0 10 Z", fill: "var(--line-strong)" }) }) }), diagram.edges.map((edge, i) => {
                                                        const a = diagram.nodes.find((n) => n.id === edge.source), b = diagram.nodes.find((n) => n.id === edge.target);
                                                        if (!a || !b)
                                                            return null;
                                                        return (_jsxs("g", { children: [_jsx("line", { x1: a.x + 95, y1: a.y + 68, x2: b.x + 95, y2: b.y + 68, stroke: "var(--line-strong)", strokeWidth: "2", markerEnd: "url(#arrow)" }), _jsx("text", { x: (a.x + b.x) / 2 + 95, y: (a.y + b.y) / 2 + 55, textAnchor: "middle", children: edge.label })] }, i));
                                                    })] }), diagram.nodes.map((n) => {
                                                const d = departments.find((x) => x.id === n.id);
                                                return (d && (_jsxs("button", { className: "canvas-node " +
                                                        (selected === n.id ? "selected" : ""), style: { left: n.x, top: n.y, background: d.color }, onClick: () => {
                                                        setSelected(n.id);
                                                        void track(user.id, "department_opened", {
                                                            department_id: n.id,
                                                        });
                                                    }, children: [_jsx("span", { className: "node-icon", children: _jsx(Icon, { name: "company" }) }), _jsx("strong", { children: d.title }), d.level && _jsxs("small", { children: [d.level, " \u0443\u0440\u043E\u0432\u0435\u043D\u044C"] })] }, n.id)));
                                            })] })) }) }), _jsx("aside", { className: "canvas-details", children: selectedDept ? (_jsxs(_Fragment, { children: [selectedDept.level && _jsxs("span", { className: "pill", children: [selectedDept.level, " \u0443\u0440\u043E\u0432\u0435\u043D\u044C"] }), _jsx("h2", { children: selectedDept.title }), _jsx("p", { children: selectedDept.responsibility }), _jsx("h3", { children: "\u041A\u043E\u043B\u043B\u0435\u043A\u0442\u0438\u0432 \u043E\u0442\u0434\u0435\u043B\u0430" }), members.length ? (members.map((m) => (_jsxs("button", { className: "member-line", onClick: () => navigate("company", "team"), children: [_jsx("b", { children: m.full_name }), _jsx("small", { children: m.position })] }, m.id)))) : (_jsx("p", { className: "small", children: "\u0421\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u044B." }))] })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: "stamp lav", children: _jsx(Icon, { name: "company" }) }), _jsx("h2", { children: "\u0412\u044B\u0431\u0435\u0440\u0438 \u043E\u0442\u0434\u0435\u043B" }), _jsx("p", { children: "\u041E\u0442\u043A\u0440\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443, \u0447\u0442\u043E\u0431\u044B \u0443\u0432\u0438\u0434\u0435\u0442\u044C \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0441\u0442\u0438 \u0438 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432." }), myDept && (_jsx("button", { className: "textlink", onClick: focusMy, children: "\u041D\u0430\u0439\u0442\u0438 \u043C\u043E\u0439 \u043E\u0442\u0434\u0435\u043B \u2192" }))] })) })] }), error && _jsx(Empty, { children: error })] })) : tab === "team" ? (teamError ? _jsx(Empty, { children: teamError }) : _jsx(TeamDirectory, { colleagues: colleagues })) : (_jsxs("div", { className: "frame stack", children: [materials.map((m) => (_jsx(Card, { title: m.title, children: m.sections.map((s) => (_jsxs("details", { className: "detail", children: [_jsx("summary", { children: s.title }), _jsx("p", { children: s.text })] }, s.title))) }, m.id))), docsError ? _jsx(Empty, { children: docsError }) : !materials.length && _jsx(Empty, { children: "\u041C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u043F\u043E\u043A\u0430 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B." })] }))] }));
}
