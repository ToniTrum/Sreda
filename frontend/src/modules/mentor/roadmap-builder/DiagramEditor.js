import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Icon } from "../../../shared/ui";
import { useEffect, useRef, useState } from "react";
import { Remote } from "../../../shared/Remote";
import { ApiError } from "../../../shared/api/client";
import { getDepartments, getDiagram, saveDiagram } from "../../../shared/api/employeeWorkspace";
import { Card, Empty } from "../../../shared/ui";
async function loadCompanyDiagram() {
    const [departments, diagram] = await Promise.all([
        getDepartments(),
        getDiagram().catch((error) => {
            if (error instanceof ApiError && error.status === 404)
                return null;
            throw error;
        }),
    ]);
    return { departments, diagram };
}
export function CompanyDiagramPage() {
    return (_jsx(Remote, { load: loadCompanyDiagram, children: ({ departments, diagram }, refresh) => (_jsx(DiagramEditor, { departments: departments, diagram: diagram, onSaved: refresh })) }));
}
function DiagramEditor({ diagram, departments, onSaved, }) {
    const [nodes, setNodes] = useState([]);
    const [edges, setEdges] = useState([]);
    const [title, setTitle] = useState("Карта компании");
    const [key, setKey] = useState("");
    const [source, setSource] = useState("");
    const [target, setTarget] = useState("");
    const [label, setLabel] = useState("");
    const [message, setMessage] = useState("");
    const [scale, setScale] = useState(100);
    const canvas = useRef(null);
    function changeScale(delta) {
        setScale((current) => Math.max(40, Math.min(180, current + delta)));
    }
    useEffect(() => {
        const field = canvas.current;
        if (!field)
            return;
        function wheel(event) {
            event.preventDefault();
            changeScale(-Math.sign(event.deltaY) * 10);
        }
        field.addEventListener("wheel", wheel, { passive: false });
        return () => field.removeEventListener("wheel", wheel);
    }, []);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const panStart = useRef(null);
    const drag = useRef(null);
    useEffect(() => {
        if (diagram) {
            setNodes(diagram.nodes);
            setEdges(diagram.edges);
            setTitle(diagram.title);
        }
    }, [diagram]);
    function addNode(id) {
        if (nodes.some((n) => n.id === id))
            return;
        setNodes([
            ...nodes,
            {
                id,
                x: 60 + (nodes.length % 3) * 280,
                y: 70 + Math.floor(nodes.length / 3) * 190,
            },
        ]);
    }
    function addEdge() {
        if (!source || !target || source === target)
            return;
        setEdges([...edges, { source, target, label }]);
        setLabel("");
    }
    async function save() {
        try {
            const updated = await saveDiagram({ title, nodes, edges }, key);
            onSaved(updated);
            setMessage("Схема сохранена в базе данных.");
        }
        catch (e) {
            setMessage(e.message);
        }
    }
    return (_jsx("div", { className: "frame-wide stack", children: _jsxs(Card, { children: [_jsx("p", { className: "small space", children: "\u0414\u043E\u0441\u0442\u0443\u043F \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442\u0441\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C. \u0414\u043E\u0431\u0430\u0432\u044C \u043E\u0442\u0434\u0435\u043B\u044B \u0438\u0437 \u0437\u0430\u0433\u043E\u0442\u043E\u0432\u043E\u043A, \u0441\u043E\u0435\u0434\u0438\u043D\u0438 \u0438\u0445 \u0441\u0442\u0440\u0435\u043B\u043A\u0430\u043C\u0438 \u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0438. \u0417\u0430\u0436\u043C\u0438 \u043B\u0435\u0432\u0443\u044E \u043A\u043D\u043E\u043F\u043A\u0443 \u043D\u0430 \u0444\u043E\u043D\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0434\u0432\u0438\u043D\u0443\u0442\u044C \u0441\u0445\u0435\u043C\u0443, \u0438\u043B\u0438 \u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0434\u0432\u0438\u043D\u0443\u0442\u044C \u043E\u0442\u0434\u0435\u043B." }), _jsxs("label", { className: "word", children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435", _jsx("input", { className: "input", value: title, onChange: (e) => setTitle(e.target.value) })] }), _jsx("div", { className: "inline wrap", children: departments.map((d) => (_jsxs("button", { className: "secondary", disabled: nodes.some((n) => n.id === d.id), onClick: () => addNode(d.id), children: ["+ ", d.title] }, d.id))) }), _jsxs("div", { className: "diagram-zoom", role: "group", "aria-label": "\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0441\u0445\u0435\u043C\u044B", children: [_jsx("button", { className: "secondary", "aria-label": "\u0423\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u044C \u043C\u0430\u0441\u0448\u0442\u0430\u0431", disabled: scale === 40, onClick: () => changeScale(-10), children: "\u2212" }), _jsxs("output", { children: [scale, "%"] }), _jsx("button", { className: "secondary", "aria-label": "\u0423\u0432\u0435\u043B\u0438\u0447\u0438\u0442\u044C \u043C\u0430\u0441\u0448\u0442\u0430\u0431", disabled: scale === 180, onClick: () => changeScale(10), children: "+" })] }), _jsx("div", { ref: canvas, className: "editor-canvas", onPointerDown: (event) => {
                        if (event.button !== 0 || event.target.closest(".canvas-node"))
                            return;
                        event.preventDefault();
                        panStart.current = {
                            pointerId: event.pointerId,
                            x: event.clientX - pan.x,
                            y: event.clientY - pan.y,
                        };
                        event.currentTarget.setPointerCapture(event.pointerId);
                    }, onPointerMove: (event) => {
                        const start = panStart.current;
                        if (start?.pointerId === event.pointerId) {
                            setPan({ x: event.clientX - start.x, y: event.clientY - start.y });
                        }
                    }, onLostPointerCapture: (event) => {
                        if (panStart.current?.pointerId === event.pointerId)
                            panStart.current = null;
                    }, children: _jsxs("div", { style: { transformOrigin: "0 0", transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale / 100})` }, children: [_jsxs("svg", { width: "1200", height: "650", "aria-hidden": "true", children: [_jsx("defs", { children: _jsx("marker", { id: "edit-arrow", viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse", children: _jsx("path", { d: "M0 0 L10 5 L0 10 Z", fill: "var(--line-strong)" }) }) }), edges.map((e, i) => {
                                        const a = nodes.find((n) => n.id === e.source), b = nodes.find((n) => n.id === e.target);
                                        return a && b ? (_jsx("line", { x1: a.x + 95, y1: a.y + 68, x2: b.x + 95, y2: b.y + 68, stroke: "var(--line-strong)", strokeWidth: "2", markerEnd: "url(#edit-arrow)" }, i)) : null;
                                    })] }), nodes.map((n) => {
                                const d = departments.find((x) => x.id === n.id);
                                return (_jsxs("div", { className: "canvas-node editable", style: { left: n.x, top: n.y, background: d?.color }, onPointerDown: (e) => {
                                        if (e.button !== 0 || e.target.closest("button"))
                                            return;
                                        drag.current = {
                                            id: n.id,
                                            x: e.clientX,
                                            y: e.clientY,
                                            nx: n.x,
                                            ny: n.y,
                                        };
                                        e.currentTarget.setPointerCapture(e.pointerId);
                                    }, onPointerMove: (e) => {
                                        if (drag.current?.id === n.id) {
                                            const v = drag.current;
                                            setNodes((old) => old.map((x) => x.id === n.id
                                                ? {
                                                    ...x,
                                                    x: Math.max(0, Math.min(990, v.nx + (e.clientX - v.x) * 100 / scale)),
                                                    y: Math.max(0, Math.min(510, v.ny + (e.clientY - v.y) * 100 / scale)),
                                                }
                                                : x));
                                        }
                                    }, onPointerUp: () => (drag.current = null), children: [_jsx("span", { className: "node-icon", children: _jsx(Icon, { name: "company" }) }), _jsx("strong", { children: d?.title || n.id }), _jsxs("small", { children: [d?.level, " \u0443\u0440\u043E\u0432\u0435\u043D\u044C"] }), _jsx("button", { className: "node-remove", onClick: () => {
                                                setNodes(nodes.filter((x) => x.id !== n.id));
                                                setEdges(edges.filter((x) => x.source !== n.id && x.target !== n.id));
                                            }, "aria-label": "Удалить " + (d?.title || n.id), children: "\u00D7" })] }, n.id));
                            })] }) }), _jsxs("div", { className: "diagram-edge-form", children: [_jsxs("select", { className: "input narrow", value: source, onChange: (e) => setSource(e.target.value), children: [_jsx("option", { value: "", children: "\u041E\u0442\u0434\u0435\u043B \u043E\u0442" }), nodes.map((n) => (_jsx("option", { value: n.id, children: departments.find((d) => d.id === n.id)?.title }, n.id)))] }), _jsxs("select", { className: "input narrow", value: target, onChange: (e) => setTarget(e.target.value), children: [_jsx("option", { value: "", children: "\u041E\u0442\u0434\u0435\u043B \u043A" }), nodes.map((n) => (_jsx("option", { value: n.id, children: departments.find((d) => d.id === n.id)?.title }, n.id)))] }), _jsx("input", { className: "input narrow", value: label, onChange: (e) => setLabel(e.target.value), placeholder: "\u041F\u043E\u0434\u043F\u0438\u0441\u044C \u0441\u0442\u0440\u0435\u043B\u043A\u0438" }), _jsx("button", { className: "secondary", onClick: addEdge, children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0432\u044F\u0437\u044C" })] }), edges.map((e, i) => (_jsxs("div", { className: "row", children: [_jsxs("span", { children: [departments.find((d) => d.id === e.source)?.title, " \u2192", " ", departments.find((d) => d.id === e.target)?.title, " \u00B7 ", e.label] }), _jsx("button", { className: "quiet end", onClick: () => setEdges(edges.filter((_, j) => j !== i)), children: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C" })] }, i))), _jsxs("label", { className: "word space", children: ["\u041A\u043B\u044E\u0447 \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F", _jsx("input", { className: "input", type: "password", autoComplete: "off", value: key, onChange: (e) => setKey(e.target.value) })] }), _jsx("button", { className: "primary", disabled: !key || !nodes.length, onClick: save, children: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0441\u0445\u0435\u043C\u0443" }), message && _jsx(Empty, { children: message })] }) }));
}
